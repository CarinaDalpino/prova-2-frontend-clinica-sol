import axios from 'axios'

type ApiErrorBody = { error?: string | string[] }

export const getErrorStatus = (error: unknown): number | null => {
    if (!axios.isAxiosError(error)) {
        return null
    }
    return error.response?.status ?? null
}

export const getErrorMessage = (error: unknown): string => {
    if (axios.isAxiosError<ApiErrorBody>(error)) {
        const apiError = error.response?.data?.error
        if (Array.isArray(apiError)) {
            return apiError.join(', ')
        }
        if (apiError) {
            return apiError
        }
        if (!error.response) {
            return 'Não foi possível conectar ao servidor.'
        }
        return `Erro ${error.response.status}`
    }
    if (error instanceof Error) {
        return error.message
    }
    return 'Erro inesperado.'
}
