import { createEvent } from '../../../utils/event.js'

// efêmero: não grava nada, só avisa a sala; quem digita vem do token, não do payload
export default createEvent({
    name: 'chat:typing',
    handle: async (payload, { socket, notify }) => {
        const roomId = Number(payload?.roomId)
        if (!socket.data.rooms.has(roomId)) {
            return { ok: false, error: 'Entre na sala antes.' }
        }
        const { userId, userName } = socket.data
        await notify('chat:typing', { roomId, userId, userName })
        return { ok: true }
    }
})
