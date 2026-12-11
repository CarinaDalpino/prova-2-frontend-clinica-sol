import test from 'node:test'
import assert from 'node:assert/strict'
import CacheService from '../app/Services/CacheService.js'

test('listKey normaliza página e limite (mesma listagem = mesma chave)', () => {
    const semParametros = CacheService.listKey('doctors', {})
    const explicito = CacheService.listKey('doctors', { page: '1', limit: '10' })
    assert.equal(semParametros, 'cache:doctors:list:page=1:limit=10')
    assert.equal(semParametros, explicito)
})

test('listKey separa entidades, páginas e limites', () => {
    assert.notEqual(CacheService.listKey('doctors', {}), CacheService.listKey('specialties', {}))
    assert.notEqual(CacheService.listKey('doctors', { page: 2 }), CacheService.listKey('doctors', { page: 1 }))
    assert.notEqual(CacheService.listKey('doctors', { limit: 5 }), CacheService.listKey('doctors', { limit: 10 }))
})

test('listKey respeita os limites da paginação (limit máximo 20)', () => {
    assert.equal(CacheService.listKey('doctors', { limit: 999 }), 'cache:doctors:list:page=1:limit=20')
    assert.equal(CacheService.listKey('doctors', { page: -3 }), 'cache:doctors:list:page=1:limit=10')
})

test('sem Redis pronto, remember chama o loader e devolve MISS (fail-open)', async () => {
    let calls = 0
    const loader = async () => {
        calls += 1
        return { data: [1, 2, 3] }
    }
    const first = await CacheService.remember('cache:teste:list', loader)
    const second = await CacheService.remember('cache:teste:list', loader)
    assert.deepEqual(first, { value: { data: [1, 2, 3] }, status: 'MISS' })
    assert.equal(second.status, 'MISS')
    assert.equal(calls, 2)
})

test('invalidate sem Redis pronto não lança erro', async () => {
    assert.equal(await CacheService.invalidate('doctors'), 0)
})

test('o TTL padrão é de 60 segundos', () => {
    assert.equal(CacheService.TTL_SECONDS, 60)
})
