import UserService from "../../../Services/UserService.js"

export default async function UpdateUserController(request, response) {
    try {
        const { name, email, password } = request.body
        if (!name || !email) {
            return response.status(400).json({ error: "Name and email are required" })
        }
        const user = await UserService.update(request.params.id, { name, email, password })
        if (!user) {
            return response.status(404).json({ error: "User not found" })
        }
        return response.json(user)
    } catch (error) {
        console.error(error)
        if (error.name === "SequelizeUniqueConstraintError") {
            return response.status(409).json({ error: "Email already exists" })
        }
        return response.status(500).json({ error: "Internal server error" })
    }
}
