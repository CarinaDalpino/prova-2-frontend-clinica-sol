import { clientApi } from './_clientApi'
import type { Paginated } from '../types/api'
import type { Doctor } from '../types/models'

export const searchDoctors = async (q: string, page: number, limit: number, signal?: AbortSignal): Promise<Paginated<Doctor>> => {
    const { data } = await clientApi.get<Paginated<Doctor>>('/search/doctors', { params: { q, page, limit }, signal })
    return data
}
