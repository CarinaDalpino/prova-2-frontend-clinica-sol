import UserService from "../../../Services/UserService.js"

export default async function ListUserController(request, response) {
    try {
        const users = await UserService.list(request.query)
        return response.json(users)
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
