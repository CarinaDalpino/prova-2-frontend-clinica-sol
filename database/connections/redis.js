import { configDotenv } from 'dotenv'
import { createClient } from 'redis'

/**
 * Conexão com o Redis (cache). Fica só na data-network, sem ports.
 * O cache é opcional: se o Redis cair, a API continua funcionando (sem cache).
 */
export default (() => {
    configDotenv({ quiet: true })

    const client = createClient({
        socket: {
            host: process.env.REDIS_HOST || 'redis_host',
            port: Number(process.env.REDIS_PORT || 6379),
            // reconecta sozinho, com espera crescente de até 3 s
            reconnectStrategy: (retries) => Math.min(retries * 250, 3000)
        }
    })

    const state = { isStarted: false, hasLoggedError: false }

    client.on('error', (error) => {
        // um aviso por queda, não um por tentativa
        if (state.hasLoggedError) {
            return
        }
        state.hasLoggedError = true
        console.error('Redis indisponível (a API segue sem cache):', error.message)
    })
    client.on('ready', () => {
        state.hasLoggedError = false
        console.log('Redis conectado.')
    })

    // quem tem processo longo (o _web.js) chama start() uma vez
    const start = () => {
        if (state.isStarted) {
            return
        }
        state.isStarted = true
        client.connect().catch((error) => console.error('Redis não conectou:', error.message))
    }

    // devolve o cliente só se estiver pronto; senão null (e o cache é ignorado)
    const getReadyClient = () => (client.isReady ? client : null)

    const close = async () => {
        if (client.isOpen) {
            await client.quit()
        }
    }

    return { start, getReadyClient, close }
})()
