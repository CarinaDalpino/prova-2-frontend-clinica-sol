import TokenService from "../../Services/TokenService.js"

/**
 * Único middleware de autenticação.
 * Lê o JWT do cookie auth_token e coloca o id do dono em request.userId.
 * Token ausente, inválido ou expirado: sempre 401.
 */
export default function AuthMiddleware(request, response, next) {
    try {
        request.userId = TokenService.verify(request.cookies?.auth_token)
        return next()
    } catch (error) {
        return response.status(401).json({ error: error.message })
    }
}
