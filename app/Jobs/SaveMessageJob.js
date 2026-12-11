import { createJob } from '../../utils/job.js'
import ChatService from '../Services/ChatService.js'

/**
 * Fila save-message. Disparado pelo Event chat:message do websocket.
 * O websocket só distribui a mensagem; quem grava no Postgres é este worker.
 */
export default createJob({
    name: 'SaveMessageJob',
    handle: async (payload) => {
        const { roomId, userId, text, createdAt } = payload
        const message = await ChatService.saveMessage({ roomId, userId, text, createdAt })
        console.log(`SaveMessageJob: mensagem ${message.id} da sala ${roomId} salva no Postgres`)
    }
})
