import UserModel from "../Models/UserModel.js"
import MessageModel from "../Models/MessageModel.js"
import UserService from "./UserService.js"

const HISTORY_LIMIT = 50

const toMessage = (row) => ({
    id: row.id,
    roomId: row.id_doctor,
    userId: row.id_user,
    userName: row.user?.name ?? "",
    text: row.text,
    createdAt: new Date(row.created_at).toISOString()
})

/**
 * Regras do chat. A sala é um veterinário; só entra quem tem a relação N×N com ele.
 * Usado pelos Events (websocket), pelo SaveMessageJob (worker) e pelo Controller do histórico.
 */
const ChatService = {
    HISTORY_LIMIT,

    /** A relação N×N é conferida AQUI, nunca pelo que o cliente afirma. */
    async isMember(userId, roomId) {
        return UserService.hasDoctor(userId, roomId)
    },

    async getUserName(userId) {
        const user = await UserModel.findByPk(userId, { attributes: ["id", "name"] })
        return user?.name ?? null
    },

    /** Últimas mensagens da sala, da mais antiga para a mais nova (sem checar vínculo: quem chama decide). */
    async recentMessages(roomId, limit = HISTORY_LIMIT) {
        const rows = await MessageModel.findAll({
            where: { id_doctor: roomId },
            include: [{ model: UserModel, as: "user", attributes: ["id", "name"] }],
            order: [["created_at", "DESC"], ["id", "DESC"]],
            limit
        })
        return rows.reverse().map(toMessage)
    },

    /** Histórico para o tutor logado. null = sem vínculo com a sala. */
    async listMessages(userId, roomId) {
        const isMember = await this.isMember(userId, roomId)
        if (!isMember) {
            return null
        }
        return this.recentMessages(roomId, HISTORY_LIMIT)
    },

    /** Chamado pelo SaveMessageJob (worker): quem grava no banco nunca é o websocket. */
    async saveMessage({ roomId, userId, text, createdAt }) {
        return MessageModel.create({
            id_doctor: roomId,
            id_user: userId,
            text,
            created_at: createdAt ? new Date(createdAt) : new Date()
        })
    }
}

export default ChatService
