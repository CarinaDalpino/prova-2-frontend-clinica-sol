import { parseCookies } from "../../../utils/cookies.js"

/**
 * Lê o cabeçalho Cookie e coloca os pares em request.cookies.
 */
export default function ParseCookiesMiddleware(request, response, next) {
    request.cookies = parseCookies(request.headers.cookie ?? "")
    return next()
}
