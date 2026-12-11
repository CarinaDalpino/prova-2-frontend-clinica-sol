import redis from '../../database/connections/redis.js'
import { getPagination } from '../../utils/pagination.js'
import { cacheHits, cacheMisses } from '../../utils/metrics.js'

/**
 * Cache-aside das listagens:
 *   1. lê do Redis; achou -> HIT
 *   2. não achou -> MISS: lê do Postgres e grava com TTL
 * Escritas (POST, PUT, DELETE) apagam as chaves da listagem afetada (invalidate).
 */
const PREFIX = 'cache'
const TTL_SECONDS = Number(process.env.CACHE_TTL_SECONDS || 60)
const COMMAND_TIMEOUT_MS = 500

/** Nenhuma chamada ao Redis pode travar a requisição. */
const withTimeout = async (promise) => {
    const timer = { id: null }
    const timeout = new Promise((_, reject) => {
        timer.id = setTimeout(() => reject(new Error('Redis timeout')), COMMAND_TIMEOUT_MS)
    })
    try {
        return await Promise.race([promise, timeout])
    } finally {
        clearTimeout(timer.id)
    }
}

/** Qualquer falha do Redis vira "sem cache", nunca erro para o usuário. */
const safely = async (operation, fallback = null) => {
    try {
        return await withTimeout(operation())
    } catch (error) {
        console.error('Cache ignorado:', error.message)
        return fallback
    }
}

const CacheService = {
    TTL_SECONDS,

    /** Mesma página e limite (já normalizados) = mesma chave. */
    listKey(entity, query) {
        const { page, limit } = getPagination(query)
        return `${PREFIX}:${entity}:list:page=${page}:limit=${limit}`
    },

    /** Devolve { value, status } com status "HIT" ou "MISS". */
    async remember(key, loader) {
        const entity = key.split(":")[1] ?? "unknown"
        const client = redis.getReadyClient()
        if (client) {
            const cached = await safely(() => client.get(key))
            const parsed = cached === null ? null : this.parse(cached)
            if (parsed !== null) {
                cacheHits.inc({ entity })
                return { value: parsed, status: 'HIT' }
            }
        }
        const value = await loader()
        if (client) {
            await safely(() => client.set(key, JSON.stringify(value), { EX: TTL_SECONDS }))
        }
        cacheMisses.inc({ entity })
        return { value, status: 'MISS' }
    },

    parse(raw) {
        try {
            return JSON.parse(raw)
        } catch {
            return null
        }
    },

    /** Apaga todas as listagens em cache de uma entidade. */
    async invalidate(entity) {
        const client = redis.getReadyClient()
        if (!client) {
            return 0
        }
        return safely(async () => {
            const keys = []
            for await (const batch of client.scanIterator({ MATCH: `${PREFIX}:${entity}:*`, COUNT: 100 })) {
                keys.push(...batch)
            }
            if (keys.length === 0) {
                return 0
            }
            return client.unlink(keys)
        }, 0)
    },

    async clearAll() {
        const client = redis.getReadyClient()
        if (!client) {
            return 0
        }
        return safely(async () => {
            const keys = []
            for await (const batch of client.scanIterator({ MATCH: `${PREFIX}:*`, COUNT: 100 })) {
                keys.push(...batch)
            }
            return keys.length === 0 ? 0 : client.unlink(keys)
        }, 0)
    }
}

export default CacheService
