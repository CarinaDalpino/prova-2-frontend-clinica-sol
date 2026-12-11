import axios from 'axios'
import { clearAuthCookie } from '../utils/cookie'

/** Único cliente HTTP do frontend. O navegador manda o cookie auth_token sozinho. */
export const clientApi = axios.create({
    baseURL: '/api',
    withCredentials: true
})

clientApi.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
        const isAxiosError = axios.isAxiosError(error)
        const isUnauthorized = isAxiosError && error.response?.status === 401
        const isLoginRequest = isAxiosError && error.config?.url === '/login'
        // 401 apaga o cookie e volta ao login (menos no próprio login, que mostra o erro)
        if (isUnauthorized && !isLoginRequest) {
            clearAuthCookie()
            window.location.href = '/login'
        }
        return Promise.reject(error)
    }
)
