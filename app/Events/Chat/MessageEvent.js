import { createEvent } from '../../../utils/event.js'
import SaveMessageJob from '../../Jobs/SaveMessageJob.js'
import ChatService from '../../Services/ChatService.js'
import { QUEUES } from '../../../utils/queues.js'

const MAX_TEXT_LENGTH = 1000

// publica a mensagem no exchange (todos veem na hora) e entrega o SaveMessageJob.
// Não grava no banco: quem grava é o worker da fila save-message.
export default createEvent({
    name: 'chat:message',
    handle: async (payload, { socket, notify }) => {
        const roomId = Number(payload?.roomId)
        const text = String(payload?.text ?? '').trim()
        if (!socket.data.rooms.has(roomId)) {
            return { ok: false, error: 'Entre na sala antes de enviar mensagens.' }
        }
        if (!text || text.length > MAX_TEXT_LENGTH) {
            return { ok: false, error: `A mensagem precisa ter de 1 a ${MAX_TEXT_LENGTH} caracteres.` }
        }
        const { userId, userName } = socket.data
        // o vínculo pode ter sido desfeito depois do join: confere de novo
        const isMember = await ChatService.isMember(userId, roomId)
        if (!isMember) {
            return { ok: false, error: 'Você não tem mais vínculo com este veterinário.' }
        }
        const createdAt = new Date().toISOString()
        const message = { roomId, userId, userName, text, createdAt }
        await notify('chat:message', { roomId, message })
        await SaveMessageJob.dispatch(QUEUES.SAVE_MESSAGE, { roomId, userId, text, createdAt })
        return { ok: true }
    }
})
