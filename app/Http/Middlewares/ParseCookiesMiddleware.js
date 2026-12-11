/**
 * Lê o cabeçalho Cookie e coloca os pares em request.cookies.
 */
export default function ParseCookiesMiddleware(request, response, next) {
    const header = request.headers.cookie ?? ""
    const cookies = {}
    for (const part of header.split(";")) {
        const separatorIndex = part.indexOf("=")
        if (separatorIndex < 0) {
            continue
        }
        const key = part.slice(0, separatorIndex).trim()
        const value = part.slice(separatorIndex + 1).trim()
        if (!key) {
            continue
        }
        try {
            cookies[key] = decodeURIComponent(value)
        } catch {
            cookies[key] = value
        }
    }
    request.cookies = cookies
    return next()
}
