import ChatService from "../../../Services/ChatService.js"

// GET /me/doctors/:id/messages  (últimas mensagens da sala; só para quem tem o vínculo N×N)
export default async function ListRoomMessagesController(request, response) {
    try {
        const roomId = Number(request.params.id)
        const messages = await ChatService.listMessages(request.userId, roomId)
        if (messages === null) {
            return response.status(403).json({ error: "Você não tem vínculo com este veterinário" })
        }
        return response.json({ data: messages })
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
