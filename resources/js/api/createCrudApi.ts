import { clientApi } from './_clientApi'
import type { CacheStatus, ListResult, Paginated } from '../types/api'

const MAX_LIMIT = 20

const toCacheStatus = (value: unknown): CacheStatus | null => {
    if (value === 'HIT' || value === 'MISS') {
        return value
    }
    return null
}

export type CrudApi<T extends { id: number }, TCreate> = {
    list: (page: number, limit?: number, signal?: AbortSignal) => Promise<Paginated<T>>
    listAll: (signal?: AbortSignal) => Promise<T[]>
    listWithMeta: (page: number, limit?: number, signal?: AbortSignal) => Promise<ListResult<T>>
    get: (id: number, signal?: AbortSignal) => Promise<T>
    create: (body: TCreate) => Promise<T>
    update: (id: number, body: TCreate) => Promise<T>
    remove: (id: number) => Promise<void>
}

/** Fábrica genérica: o mesmo código tipado atende qualquer entidade. */
export const createCrudApi = <T extends { id: number }, TCreate>(resource: string): CrudApi<T, TCreate> => ({
    list: async (page, limit = 10, signal) => {
        const { data } = await clientApi.get<Paginated<T>>(`/${resource}`, { params: { page, limit }, signal })
        return data
    },
    listAll: async (signal) => {
        const fetchFrom = async (page: number): Promise<T[]> => {
            const { data } = await clientApi.get<Paginated<T>>(`/${resource}`, { params: { page, limit: MAX_LIMIT }, signal })
            if (data.next === null) {
                return data.data
            }
            return [...data.data, ...(await fetchFrom(data.next))]
        }
        return fetchFrom(1)
    },
    listWithMeta: async (page, limit = 10, signal) => {
        const response = await clientApi.get<Paginated<T>>(`/${resource}`, { params: { page, limit }, signal })
        return { page: response.data, cache: toCacheStatus(response.headers['x-cache']) }
    },
    get: async (id, signal) => {
        const { data } = await clientApi.get<T>(`/${resource}/${id}`, { signal })
        return data
    },
    create: async (body) => {
        const { data } = await clientApi.post<T>(`/${resource}`, body)
        return data
    },
    update: async (id, body) => {
        const { data } = await clientApi.put<T>(`/${resource}/${id}`, body)
        return data
    },
    remove: async (id) => {
        await clientApi.delete(`/${resource}/${id}`)
    }
})
