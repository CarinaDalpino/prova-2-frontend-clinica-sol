import test from 'node:test'
import assert from 'node:assert/strict'
import { createJob } from '../utils/job.js'
import { QUEUES } from '../utils/queues.js'
import SyncElasticJob from '../app/Jobs/SyncElasticJob.js'
import DoctorElasticService from '../app/Services/DoctorElasticService.js'

test('createJob devolve name, handle e dispatch', () => {
    const job = createJob({ name: 'ExampleJob', handle: async () => {} })
    assert.equal(job.name, 'ExampleJob')
    assert.equal(typeof job.handle, 'function')
    assert.equal(typeof job.dispatch, 'function')
})

test('dispatch exige o nome da fila', async () => {
    const job = createJob({ name: 'ExampleJob', handle: async () => {} })
    await assert.rejects(() => job.dispatch(), /fila/)
})

test('SyncElasticJob usa o nome esperado e a fila sync-elastic existe', () => {
    assert.equal(SyncElasticJob.name, 'SyncElasticJob')
    assert.equal(QUEUES.SYNC_ELASTIC, 'sync-elastic')
    assert.equal(QUEUES.SAVE_MESSAGE, 'save-message')
})

test('o documento do Elastic só leva campos públicos (nada sensível)', () => {
    const doctor = {
        id: 1,
        name: 'Dra. Teste',
        crmv: 'CRMV-SP 1',
        specialty: { name: 'Cirurgia' },
        picture: 'foto.png',
        password: 'segredo',
        email: 'x@x.com'
    }
    const document = DoctorElasticService.toDocument(doctor)
    assert.deepEqual(Object.keys(document).sort(), ['crmv', 'name', 'specialty'])
    assert.equal(document.specialty, 'Cirurgia')
})
