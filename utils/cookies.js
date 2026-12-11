/** Transforma o cabeçalho "Cookie: a=1; b=2" em { a: "1", b: "2" }. */
export function parseCookies(header = '') {
    const cookies = {}
    for (const part of header.split(';')) {
        const separatorIndex = part.indexOf('=')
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
    return cookies
}
