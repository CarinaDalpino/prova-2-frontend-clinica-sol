import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import UserModel from "../../Models/UserModel.js"

const TOKEN_EXPIRES_IN_SECONDS = 60 * 60 * 24

/**
 * POST /login  (e-mail e senha) -> { token, expires_in }
 * O navegador grava o token no cookie auth_token (path=/, SameSite=Strict).
 */
export default async function LoginController(request, response) {
    try {
        const { email, password } = request.body
        if (!email || !password) {
            return response.status(400).json({ error: "Email and password are required" })
        }
        const user = await UserModel.findOne({ where: { email } })
        if (!user) {
            return response.status(401).json({ error: "Invalid email or password" })
        }
        const isPasswordValid = await bcrypt.compare(password, user.password)
        if (!isPasswordValid) {
            return response.status(401).json({ error: "Invalid email or password" })
        }
        const token = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET,
            { expiresIn: TOKEN_EXPIRES_IN_SECONDS }
        )
        return response.status(200).json({ token, expires_in: TOKEN_EXPIRES_IN_SECONDS })
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
