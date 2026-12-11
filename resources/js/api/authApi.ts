import { clientApi } from './_clientApi'
import type { LoginResponse } from '../types/api'
import type { UserBase, UserCreate } from '../types/models'

export const login = async (email: string, password: string): Promise<LoginResponse> => {
    const body = new URLSearchParams({ email, password })
    const { data } = await clientApi.post<LoginResponse>('/login', body)
    return data
}

export const register = async (body: UserCreate): Promise<UserBase> => {
    const { data } = await clientApi.post<UserBase>('/users', body)
    return data
}
