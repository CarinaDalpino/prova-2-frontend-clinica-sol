import UserService from "../../../Services/UserService.js"
import ImageService from "../../../Services/ImageService.js"

export default async function DeleteMeController(request, response) {
    try {
        const user = await UserService.find(request.userId)
        if (!user) {
            return response.status(404).json({ error: "User not found" })
        }
        await ImageService.remove("users", user.picture)
        await UserService.remove(request.userId)
        return response.status(204).send()
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
