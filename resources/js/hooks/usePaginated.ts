import { useEffect, useState } from 'react'
import { useAxios } from './useAxios'
import type { ListResult } from '../types/api'

type Fetcher<T> = (page: number, limit: number, signal: AbortSignal) => Promise<ListResult<T>>

/** Lista paginada genérica: página atual + useAxios<ListResult<T>>. */
export const usePaginated = <T>(fetcher: Fetcher<T>, limit = 10) => {
    const [page, setPage] = useState(1)
    const result = useAxios<ListResult<T>>((signal) => fetcher(page, limit, signal), [page, limit])

    // apagou o último item da última página: volta uma página
    useEffect(() => {
        const isEmptyPage = result.data !== null && result.data.page.data.length === 0
        if (isEmptyPage && page > 1) {
            setPage(page - 1)
        }
    }, [result.data, page])

    return { ...result, page, setPage }
}
