import { clientApi } from './_clientApi'
import { createCrudApi } from './createCrudApi'
import type { AddDoctorsResult } from '../types/api'
import type { Pet, PetCreate, User, UserBase, UserUpdate } from '../types/models'
import { getErrorStatus } from '../utils/getErrorMessage'

/** API Contextual: quem é o usuário vem do cookie, nunca da URL */
export const getMe = async (signal?: AbortSignal): Promise<User> => {
    const { data } = await clientApi.get<User>('/me', { signal })
    return data
}

export const updateMe = async (body: UserUpdate): Promise<User> => {
    const { data } = await clientApi.put<User>('/me', body)
    return data
}

export const uploadMyPicture = async (file: File): Promise<UserBase> => {
    const body = new FormData()
    body.append('image', file)
    const { data } = await clientApi.post<UserBase>('/me/picture', body)
    return data
}

/** A rota exige o cookie e <img src> não o envia: baixamos como blob. null = sem foto. */
export const getMyPictureBlob = async (signal?: AbortSignal): Promise<Blob | null> => {
    try {
        const { data } = await clientApi.get<Blob>('/me/picture', { responseType: 'blob', signal })
        return data
    } catch (error) {
        if (getErrorStatus(error) === 404) {
            return null
        }
        throw error
    }
}

export const addMyDoctors = async (doctorIds: number[]): Promise<AddDoctorsResult> => {
    const { data } = await clientApi.post<AddDoctorsResult>('/me/doctors', { doctor_ids: doctorIds })
    return data
}

export const removeMyDoctor = async (doctorId: number): Promise<void> => {
    await clientApi.delete(`/me/doctors/${doctorId}`)
}

export const petApi = createCrudApi<Pet, PetCreate>('me/pets')
