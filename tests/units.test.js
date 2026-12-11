import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { createEvent } from '../utils/event.js'
import { createJob } from '../utils/job.js'
import { createTool } from '../utils/tool.js'
import { createCommand } from '../utils/command.js'
import loadEvents from '../utils/loadEvents.js'

test('createEvent devolve { name, handle }', () => {
    const handle = async () => {}
    assert.deepEqual(createEvent({ name: 'chat:join', handle }), { name: 'chat:join', handle })
})

test('createEvent valida name e handle', () => {
    assert.throws(() => createEvent({ handle: () => {} }), /name/)
    assert.throws(() => createEvent({ name: 'x' }), /handle/)
})

test('createJob valida name e handle', () => {
    assert.throws(() => createJob({ handle: () => {} }), /name/)
    assert.throws(() => createJob({ name: 'SaveMessageJob' }), /handle/)
})

test('createTool exige description', () => {
    assert.throws(() => createTool({ name: 'buscar_doctors', handle: () => {} }), /description/)
})

test('createCommand valida name e handle', () => {
    assert.throws(() => createCommand({ handle: () => {} }), /name/)
    assert.throws(() => createCommand({ name: 'migrate' }), /handle/)
})

test('loadEvents carrega arquivos de subpastas sem registro manual', async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'events-'))
    await fs.mkdir(path.join(directory, 'Chat'))
    const factoryUrl = new URL('../utils/event.js', import.meta.url).href
    await fs.writeFile(
        path.join(directory, 'Chat', 'PingEvent.js'),
        `import { createEvent } from '${factoryUrl}'\nexport default createEvent({ name: 'chat:ping', handle: async () => 'pong' })\n`
    )
    const events = await loadEvents(directory)
    assert.equal(events.size, 1)
    assert.equal(await events.get('chat:ping')(), 'pong')
    await fs.rm(directory, { recursive: true })
})
