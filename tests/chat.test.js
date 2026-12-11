import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import { parseCookies } from '../utils/cookies.js'
import TokenService, { AuthError } from '../app/Services/TokenService.js'
import MessageEvent from '../app/Events/Chat/MessageEvent.js'
import TypingEvent from '../app/Events/Chat/TypingEvent.js'
import JoinEvent from '../app/Events/Chat/JoinEvent.js'
import loadEvents from '../utils/loadEvents.js'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

process.env.JWT_SECRET = 'segredo-de-teste'

const fakeSocket = (rooms = []) => ({
    id: 'socket-1',
    data: { userId: 1, userName: 'Tutor', rooms: new Set(rooms) },
    join: () => {}
})

const recordNotify = () => {
    const calls = []
    const notify = async (event, payload) => calls.push({ event, payload })
    return { calls, notify }
}

test('parseCookies lê pares, ignora lixo e decodifica', () => {
    assert.deepEqual(parseCookies('a=1; auth_token=abc.def; b=x%20y'), { a: '1', auth_token: 'abc.def', b: 'x y' })
    assert.deepEqual(parseCookies('semigual; =vazio'), {})
    assert.deepEqual(parseCookies(), {})
})

test('TokenService distingue ausente, inválido e expirado', () => {
    assert.throws(() => TokenService.verify(undefined), (error) => error instanceof AuthError && error.message === 'Token ausente')
    assert.throws(() => TokenService.verify('lixo'), (error) => error.message === 'Token inválido')
    const expired = jwt.sign({ id: 1 }, process.env.JWT_SECRET, { expiresIn: -10 })
    assert.throws(() => TokenService.verify(expired), (error) => error.message === 'Token expirado')
    const wrongSecret = jwt.sign({ id: 1 }, 'outro-segredo')
    assert.throws(() => TokenService.verify(wrongSecret), (error) => error.message === 'Token inválido')
})

test('TokenService devolve o id de um token válido', () => {
    const token = jwt.sign({ id: 42 }, process.env.JWT_SECRET, { expiresIn: 60 })
    assert.equal(TokenService.verify(token), 42)
})

test('os 3 Events existem com os nomes do briefing', () => {
    assert.deepEqual([JoinEvent.name, MessageEvent.name, TypingEvent.name].sort(), ['chat:join', 'chat:message', 'chat:typing'])
})

test('loadEvents encontra os 3 Events de app/Events sem registro manual', async () => {
    const directory = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app', 'Events')
    const events = await loadEvents(directory)
    assert.deepEqual([...events.keys()].sort(), ['chat:join', 'chat:message', 'chat:typing'])
})

test('chat:join recusa sala inválida sem consultar nada', async () => {
    const { calls, notify } = recordNotify()
    const result = await JoinEvent.handle({ roomId: 'abc' }, { socket: fakeSocket(), notify })
    assert.equal(result.ok, false)
    assert.equal(calls.length, 0)
})

test('chat:message recusa quem não entrou na sala e não publica nada', async () => {
    const { calls, notify } = recordNotify()
    const result = await MessageEvent.handle({ roomId: 1, text: 'oi' }, { socket: fakeSocket([]), notify })
    assert.equal(result.ok, false)
    assert.equal(calls.length, 0)
})

test('chat:message recusa texto vazio ou grande demais (antes de qualquer banco)', async () => {
    const { calls, notify } = recordNotify()
    const socket = fakeSocket([1])
    assert.equal((await MessageEvent.handle({ roomId: 1, text: '   ' }, { socket, notify })).ok, false)
    assert.equal((await MessageEvent.handle({ roomId: 1, text: 'x'.repeat(1001) }, { socket, notify })).ok, false)
    assert.equal(calls.length, 0)
})

test('chat:typing só publica para quem está na sala e usa o nome do TOKEN', async () => {
    const { calls, notify } = recordNotify()
    const denied = await TypingEvent.handle({ roomId: 5 }, { socket: fakeSocket([1]), notify })
    assert.equal(denied.ok, false)
    assert.equal(calls.length, 0)

    const allowed = await TypingEvent.handle({ roomId: 1, userId: 999, userName: 'FALSO' }, { socket: fakeSocket([1]), notify })
    assert.equal(allowed.ok, true)
    assert.deepEqual(calls, [{ event: 'chat:typing', payload: { roomId: 1, userId: 1, userName: 'Tutor' } }])
})
