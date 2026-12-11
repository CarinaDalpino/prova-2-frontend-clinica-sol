import UserService from "../../../Services/UserService.js"

export default async function DeleteUserController(request, response) {
    try {
        const isRemoved = await UserService.remove(request.params.id)
        if (!isRemoved) {
            return response.status(404).json({ error: "User not found" })
        }
        return response.status(204).send()
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
