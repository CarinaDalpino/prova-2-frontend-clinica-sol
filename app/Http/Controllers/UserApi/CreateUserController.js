import UserService from "../../../Services/UserService.js"

export default async function CreateUserController(request, response) {
    try {
        const { name, email, password } = request.body
        const errors = []
        if (!name) {
            errors.push("name obrigatório!")
        }
        if (!email) {
            errors.push("email obrigatório!")
        }
        if (!password) {
            errors.push("password obrigatório!")
        }
        if (errors.length > 0) {
            return response.status(400).json({ error: errors })
        }
        const user = await UserService.create({ name, email, password })
        return response.status(201).json(user)
    } catch (error) {
        console.error(error)
        if (error.name === "SequelizeUniqueConstraintError") {
            return response.status(409).json({ error: "Email already exists" })
        }
        return response.status(500).json({ error: "Internal server error" })
    }
}
