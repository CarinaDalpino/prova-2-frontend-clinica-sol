import redis from "../../database/connections/redis.js"

/**
 * Quem está online em cada sala. Fica no Redis para valer entre vários servidores websocket:
 * um hash por sala, socketId -> { userId, name }.
 */
const PREFIX = "presence:room"
const EXPIRES_IN_SECONDS = 60 * 60 * 24
const WAIT_MS = 3000

const keyOf = (roomId) => `${PREFIX}:${roomId}`

const waitForClient = async () => {
    const deadline = Date.now() + WAIT_MS
    while (Date.now() < deadline) {
        const client = redis.getReadyClient()
        if (client) {
            return client
        }
        await new Promise((resolve) => setTimeout(resolve, 100))
    }
    throw new Error("Redis indisponível: não foi possível registrar a presença")
}

const PresenceService = {
    async join(roomId, socketId, user) {
        const client = await waitForClient()
        await client.hSet(keyOf(roomId), socketId, JSON.stringify(user))
        await client.expire(keyOf(roomId), EXPIRES_IN_SECONDS)
    },

    async leave(roomId, socketId) {
        const client = redis.getReadyClient()
        if (!client) {
            return
        }
        await client.hDel(keyOf(roomId), socketId)
    },

    /** Usuários online, sem repetir (o mesmo usuário em duas abas conta uma vez). */
    async list(roomId) {
        const client = await waitForClient()
        const entries = await client.hGetAll(keyOf(roomId))
        const byUser = new Map()
        for (const raw of Object.values(entries)) {
            const { userId, name } = JSON.parse(raw)
            byUser.set(userId, { userId, name })
        }
        return [...byUser.values()].sort((a, b) => a.name.localeCompare(b.name))
    }
}

export default PresenceService
