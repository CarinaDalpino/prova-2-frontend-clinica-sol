const COOKIE_NAME = 'auth_token'

/** O JWT vive SÓ neste cookie: nunca em localStorage, sessionStorage ou variável global. */
export const setAuthCookie = (token: string, maxAgeSeconds: number): void => {
    document.cookie = `${COOKIE_NAME}=${token}; path=/; max-age=${maxAgeSeconds}; SameSite=Strict`
}

export const clearAuthCookie = (): void => {
    document.cookie = `${COOKIE_NAME}=; path=/; max-age=0; SameSite=Strict`
}

export const hasAuthCookie = (): boolean => {
    return document.cookie
        .split(';')
        .map((part) => part.trim())
        .some((part) => part.startsWith(`${COOKIE_NAME}=`) && part.length > COOKIE_NAME.length + 1)
}
