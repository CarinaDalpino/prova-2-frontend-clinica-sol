export type Paginated<T> = {
    page: number
    limit: number
    total: number
    next: number | null
    data: T[]
}

export type CacheStatus = 'HIT' | 'MISS'

export type ListResult<T> = {
    page: Paginated<T>
    cache: CacheStatus | null
}

export type LoginResponse = {
    token: string
    expires_in: number
}

export type AddDoctorsResult = {
    added: number[]
    ignored: number[]
}
