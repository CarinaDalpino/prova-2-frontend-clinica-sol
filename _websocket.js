import { Command } from 'commander'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Server } from 'socket.io'
import app from './bootstrap/app.js'
import rabbit from './database/connections/rabbit.js'
import redis from './database/connections/redis.js'
import ChatService from './app/Services/ChatService.js'
import PresenceService from './app/Services/PresenceService.js'
import TokenService from './app/Services/TokenService.js'
import { Gauge } from 'prom-client'
import { parseCookies } from './utils/cookies.js'
import { register } from './utils/metrics.js'
import loadEvents from './utils/loadEvents.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const program = new Command()
program
    .name('websocket')
    .description('Servidor WebSocket: segura as conexões e distribui os eventos pelo RabbitMQ')
    .option('--exchange <exchange>', 'exchange fanout que este servidor assina', 'notifications')
    .option('--port <port>', 'porta do servidor (só dentro da rede)', '3001')
    .parse(process.argv)

const { exchange, port } = program.opts()

app()
redis.start()

// o entrypoint não conhece nenhum Event: o loader varre app/Events
const events = await loadEvents(path.join(__dirname, 'app', 'Events'))
if (events.size === 0) {
    console.warn('Atenção: nenhum Event encontrado em app/Events')
}

// /metrics é só para o Prometheus (o Nginx só repassa /socket.io/ para cá)
const httpServer = createServer(async (request, response) => {
    if (request.url === '/metrics') {
        response.setHeader('Content-Type', register.contentType)
        response.end(await register.metrics())
        return
    }
    response.statusCode = 404
    response.end()
})
const io = new Server(httpServer, { serveClient: false })

new Gauge({
    name: 'websocket_connections',
    help: 'Conexões websocket abertas neste servidor',
    registers: [register],
    collect() {
        this.set(io.engine.clientsCount)
    }
})

await rabbit.connect()

// o Event só enxerga "notify": o exchange fica preso aqui
const notify = (event, payload) => rabbit.notify(exchange, event, payload)

// JWT no handshake, vindo do COOKIE. Sem token válido, a conexão nem abre.
io.use(async (socket, next) => {
    try {
        const cookies = parseCookies(socket.handshake.headers.cookie ?? '')
        const userId = TokenService.verify(cookies.auth_token)
        const userName = await ChatService.getUserName(userId)
        if (!userName) {
            return next(new Error('Usuário não encontrado'))
        }
        socket.data.userId = userId
        socket.data.userName = userName
        socket.data.rooms = new Set()
        return next()
    } catch (error) {
        return next(new Error(error.message))
    }
})

io.on('connection', (socket) => {
    console.log(`Conectado: ${socket.data.userName} (usuário ${socket.data.userId}) socket ${socket.id}`)

    for (const [name, handle] of events) {
        socket.on(name, async (payload, ack) => {
            try {
                const result = await handle(payload, { socket, notify })
                if (typeof ack === 'function') {
                    ack(result ?? { ok: true })
                }
            } catch (error) {
                console.error(`Erro no Event ${name}:`, error)
                if (typeof ack === 'function') {
                    ack({ ok: false, error: 'Erro interno.' })
                }
            }
        })
    }

    // saiu: remove da presença das salas e avisa quem ficou
    socket.on('disconnect', async () => {
        console.log(`Saiu: ${socket.data.userName} socket ${socket.id}`)
        for (const roomId of socket.data.rooms) {
            try {
                await PresenceService.leave(roomId, socket.id)
                const users = await PresenceService.list(roomId)
                await notify('chat:presence', { roomId, users })
            } catch (error) {
                console.error('Erro ao atualizar a presença:', error.message)
            }
        }
    })
})

// Volta do exchange: cada servidor cria a SUA fila dinâmica e entrega aos SEUS clientes da sala
await rabbit.subscribe(exchange, (event, payload) => {
    io.to(`room:${payload.roomId}`).emit(event, payload)
})

const shutdown = async () => {
    console.log('Encerrando websocket...')
    io.close()
    await rabbit.close()
    await redis.close()
    process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

httpServer.listen(Number(port), () => {
    console.log(`Websocket iniciado na porta ${port}. Exchange: ${exchange}. Events: ${[...events.keys()].join(', ')}`)
})
