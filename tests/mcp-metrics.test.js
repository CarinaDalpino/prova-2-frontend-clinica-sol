import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { EventEmitter } from 'node:events'
import { fileURLToPath } from 'node:url'
import { createTool } from '../utils/tool.js'
import loadTools from '../utils/loadTools.js'
import { register, cacheHits, cacheMisses, jobsDispatched, httpDuration } from '../utils/metrics.js'
import MetricsMiddleware from '../app/Http/Middlewares/MetricsMiddleware.js'

const toolsDirectory = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app', 'Tools')

test('createTool exige name, description e handle', () => {
    assert.throws(() => createTool({ description: 'x', handle: () => {} }), /name/)
    assert.throws(() => createTool({ name: 'x', handle: () => {} }), /description/)
    assert.throws(() => createTool({ name: 'x', description: 'x' }), /handle/)
})

test('loadTools carrega as Tools de app/Tools (mínimo 3) sem registro manual', async () => {
    const tools = await loadTools(toolsDirectory)
    assert.ok(tools.length >= 3, `só ${tools.length} Tools`)
})

test('toda Tool tem nome em snake_case e uma description que diz quando usar e quando NÃO usar', async () => {
    const tools = await loadTools(toolsDirectory)
    for (const tool of tools) {
        assert.match(tool.name, /^[a-z]+(_[a-z]+)*$/, `nome fora do padrão: ${tool.name}`)
        assert.match(tool.description, /Use quando/, `${tool.name}: falta "Use quando"`)
        assert.match(tool.description, /NÃO/, `${tool.name}: falta dizer quando NÃO usar`)
        assert.match(tool.description, /Só leitura/, `${tool.name}: falta declarar que é só leitura`)
    }
})

test('todo argumento das Tools tem .describe()', async () => {
    const tools = await loadTools(toolsDirectory)
    for (const tool of tools) {
        for (const [argument, schema] of Object.entries(tool.input)) {
            assert.ok(schema.description, `${tool.name}.${argument} sem describe()`)
        }
    }
})

test('os nomes das Tools não se repetem', async () => {
    const tools = await loadTools(toolsDirectory)
    assert.equal(new Set(tools.map((tool) => tool.name)).size, tools.length)
})

test('as métricas exigidas pelo briefing estão registradas', async () => {
    cacheHits.inc({ entity: 'teste' })
    cacheMisses.inc({ entity: 'teste' })
    jobsDispatched.inc({ job_name: 'TesteJob', queue: 'teste' })
    const text = await register.metrics()
    for (const name of ['http_request_duration_seconds', 'cache_hits_total', 'cache_misses_total', 'jobs_dispatched_total']) {
        assert.ok(text.includes(name), `falta ${name}`)
    }
    assert.match(text, /jobs_dispatched_total\{job_name="TesteJob"/)
})

const fakeRequest = (overrides) => ({ method: 'GET', path: '/doctors/1', baseUrl: '', route: undefined, ...overrides })
const fakeResponse = (statusCode) => Object.assign(new EventEmitter(), { statusCode })

const labelAfter = async (request, response) => {
    httpDuration.reset()
    MetricsMiddleware(request, response, () => {})
    response.emit('finish')
    const { values } = await httpDuration.get()
    return values.find((value) => value.metricName === 'http_request_duration_seconds_count')?.labels
}

test('MetricsMiddleware rotula com o padrão da rota (:id), não com o valor', async () => {
    const labels = await labelAfter(
        fakeRequest({ baseUrl: '/doctors', route: { path: '/:id' } }),
        fakeResponse(200)
    )
    assert.deepEqual(labels, { method: 'GET', route: '/doctors/:id', status: '200' })
})

test('MetricsMiddleware: barrada por middleware (401) leva o prefixo; sem rota é "unmatched"', async () => {
    const barred = await labelAfter(fakeRequest({ baseUrl: '/me' }), fakeResponse(401))
    assert.equal(barred.route, '/me')
    assert.equal(barred.status, '401')
    const unknown = await labelAfter(fakeRequest({ baseUrl: '' }), fakeResponse(404))
    assert.equal(unknown.route, 'unmatched')
})

test('MetricsMiddleware ignora o próprio /metrics', async () => {
    httpDuration.reset()
    const response = fakeResponse(200)
    let wasCalled = false
    MetricsMiddleware(fakeRequest({ path: '/metrics' }), response, () => { wasCalled = true })
    response.emit('finish')
    const { values } = await httpDuration.get()
    assert.equal(wasCalled, true)
    assert.equal(values.length, 0)
})
