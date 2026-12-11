import { configDotenv } from 'dotenv'
import { connect as amqpConnect } from 'amqplib'
import { sleep } from '../../utils/sleep.js'

/**
 * Conexão única com o RabbitMQ (uma por processo).
 * Produtor: publish(queue, message). Consumidor: consume(queue, handler).
 */
export default (() => {
    configDotenv({ quiet: true })

    const options = {
        protocol: 'amqp',
        hostname: process.env.RABBITMQ_HOST || 'rabbitmq_host',
        port: Number(process.env.RABBITMQ_PORT || 5672),
        username: process.env.RABBITMQ_USER,
        password: process.env.RABBITMQ_PASSWORD
    }

    const MAX_ATTEMPTS = 15
    const RETRY_DELAY_MS = 3000

    // estado do processo, guardado num objeto constante
    const state = { connection: null, channel: null }

    const openConnection = async (attempt) => {
        try {
            return await amqpConnect(options)
        } catch (error) {
            if (attempt >= MAX_ATTEMPTS) {
                throw error
            }
            console.warn(`RabbitMQ indisponível (tentativa ${attempt}/${MAX_ATTEMPTS}). Nova tentativa em ${RETRY_DELAY_MS / 1000}s...`)
            await sleep(RETRY_DELAY_MS)
            return openConnection(attempt + 1)
        }
    }

    const connect = async () => {
        if (state.connection) {
            return state.connection
        }
        const connection = await openConnection(1)
        connection.on('close', () => {
            state.connection = null
            state.channel = null
        })
        connection.on('error', (error) => console.error('RabbitMQ erro de conexão:', error.message))
        state.connection = connection
        return connection
    }

    const createChannel = async () => {
        if (!state.channel) {
            const connection = await connect()
            state.channel = await connection.createChannel()
        }
        return state.channel
    }

    const isConnected = () => state.connection !== null

    const assertQueue = async (queue) => {
        const ch = await createChannel()
        await ch.assertQueue(queue, { durable: true })
        return ch
    }

    // fanout: copia a mensagem para TODAS as filas ligadas ao exchange (uma por servidor websocket)
    const assertExchange = async (exchange) => {
        const ch = await createChannel()
        await ch.assertExchange(exchange, 'fanout', { durable: false })
        return ch
    }

    // Produtor: publica no exchange. Quem entrega ao navegador é o servidor websocket, não quem publica.
    const notify = async (exchange, event, payload) => {
        const ch = await assertExchange(exchange)
        const buffer = Buffer.from(JSON.stringify({ event, payload }))
        return ch.publish(exchange, '', buffer)
    }

    // Consumidor: cria uma fila DINÂMICA só deste processo (nome vazio, exclusive) e a liga ao exchange
    const subscribe = async (exchange, onNotification) => {
        const ch = await assertExchange(exchange)
        const { queue } = await ch.assertQueue('', { exclusive: true })
        await ch.bindQueue(queue, exchange, '')
        return ch.consume(queue, (msg) => {
            if (!msg) {
                return
            }
            const { event, payload } = JSON.parse(msg.content.toString())
            onNotification(event, payload)
        }, { noAck: true })
    }

    // mensagem persistente numa fila durável: sobrevive a reiniciar o RabbitMQ
    const publish = async (queue, message) => {
        const ch = await assertQueue(queue)
        const buffer = Buffer.from(JSON.stringify(message))
        return ch.sendToQueue(queue, buffer, { persistent: true, contentType: 'application/json' })
    }

    /**
     * Consome UMA fila, uma mensagem por vez.
     * handler(message) ok -> ack. handler lança -> tenta mais uma vez; falhou de novo -> descarta (nack sem requeue).
     */
    const consume = async (queue, handler) => {
        const ch = await assertQueue(queue)
        await ch.prefetch(1)
        return ch.consume(queue, async (msg) => {
            if (!msg) {
                return
            }
            try {
                await handler(JSON.parse(msg.content.toString()))
                ch.ack(msg)
            } catch (error) {
                const isFirstAttempt = !msg.fields.redelivered
                console.error(`Falha ao processar mensagem (${isFirstAttempt ? 'vai tentar de novo' : 'descartada'}):`, error.message)
                ch.nack(msg, false, isFirstAttempt)
            }
        })
    }

    const close = async () => {
        const { channel, connection } = state
        state.channel = null
        state.connection = null
        if (channel) {
            await channel.close().catch(() => {})
        }
        if (connection) {
            await connection.close().catch(() => {})
        }
    }

    return { connect, isConnected, createChannel, assertQueue, assertExchange, notify, subscribe, publish, consume, close }
})()
