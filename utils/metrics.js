import { Registry, Histogram, Counter, collectDefaultMetrics } from 'prom-client'

/**
 * Métricas no formato do Prometheus (GET /metrics).
 * O processo só EXPÕE os números; quem busca (pull) é o Prometheus e quem desenha é o Grafana.
 */
export const register = new Registry()

// memória, CPU e event loop do próprio processo Node
collectDefaultMetrics({ register })

// duração de cada requisição (o histograma também dá a contagem: req/s e taxa de erro)
export const httpDuration = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duração das requisições HTTP em segundos',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5],
    registers: [register]
})

// cache Redis: acertos e erros por entidade
export const cacheHits = new Counter({
    name: 'cache_hits_total',
    help: 'Listagens servidas pelo cache Redis (HIT)',
    labelNames: ['entity'],
    registers: [register]
})

export const cacheMisses = new Counter({
    name: 'cache_misses_total',
    help: 'Listagens lidas do Postgres porque não estavam no cache (MISS)',
    labelNames: ['entity'],
    registers: [register]
})

// Jobs entregues às filas, por Job
export const jobsDispatched = new Counter({
    name: 'jobs_dispatched_total',
    help: 'Jobs despachados para as filas do RabbitMQ',
    // "job_name" e não "job": o Prometheus já usa o rótulo "job" para dizer de onde veio a coleta
    labelNames: ['job_name', 'queue'],
    registers: [register]
})
