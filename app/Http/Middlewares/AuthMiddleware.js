import jwt from "jsonwebtoken"

/**
 * Único middleware de autenticação.
 * Lê o JWT do cookie auth_token e coloca o id do dono em request.userId.
 * Token ausente, inválido ou expirado: sempre 401.
 */
export default function AuthMiddleware(request, response, next) {
    const token = request.cookies?.auth_token
    if (!token) {
        return response.status(401).json({ error: "Token ausente" })
    }
    try {
        const { id } = jwt.verify(token, process.env.JWT_SECRET)
        request.userId = id
        return next()
    } catch (error) {
        const message = (error.name === "TokenExpiredError") ? "Token expirado" : "Token inválido"
        return response.status(401).json({ error: message })
    }
}
