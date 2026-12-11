import { createEvent } from '../../../utils/event.js'
import ChatService from '../../Services/ChatService.js'
import PresenceService from '../../Services/PresenceService.js'

// o usuário entra numa sala com a qual tem relação N×N; todos da sala recebem quem está online
export default createEvent({
    name: 'chat:join',
    handle: async (payload, { socket, notify }) => {
        const roomId = Number(payload?.roomId)
        if (!Number.isInteger(roomId) || roomId < 1) {
            return { ok: false, error: 'Sala inválida.' }
        }
        // quem é o usuário vem do token (socket.data), nunca do payload
        const { userId } = socket.data
        const isMember = await ChatService.isMember(userId, roomId)
        if (!isMember) {
            return { ok: false, error: 'Você não tem vínculo com este veterinário.' }
        }
        socket.join(`room:${roomId}`)
        socket.data.rooms.add(roomId)
        await PresenceService.join(roomId, socket.id, { userId, name: socket.data.userName })
        const users = await PresenceService.list(roomId)
        await notify('chat:presence', { roomId, users })
        return { ok: true }
    }
})
