import jwt from "jsonwebtoken"

export class AuthError extends Error {
    constructor(message) {
        super(message)
        this.name = "AuthError"
    }
}

/** Valida o JWT do cookie auth_token. Mesma regra no HTTP (AuthMiddleware) e no websocket. */
const TokenService = {
    /** Devolve o id do usuário. Lança AuthError: token ausente, inválido ou expirado. */
    verify(token) {
        if (!token) {
            throw new AuthError("Token ausente")
        }
        try {
            const { id } = jwt.verify(token, process.env.JWT_SECRET)
            return id
        } catch (error) {
            const message = (error.name === "TokenExpiredError") ? "Token expirado" : "Token inválido"
            throw new AuthError(message)
        }
    }
}

export default TokenService
