import { useEffect, useState, type DependencyList } from 'react'
import { getErrorMessage } from '../utils/getErrorMessage'

type UseAxiosResult<T> = {
    data: T | null
    error: string
    isLoading: boolean
    reload: () => void
}

/**
 * Busca dados com loading, erro e cancelamento (AbortController).
 * Refaz a chamada quando `deps` mudam ou quando `reload()` é chamado.
 */
export const useAxios = <T>(
    request: (signal: AbortSignal) => Promise<T>,
    deps: DependencyList
): UseAxiosResult<T> => {
    const [data, setData] = useState<T | null>(null)
    const [error, setError] = useState('')
    const [isLoading, setIsLoading] = useState(true)
    const [reloadCount, setReloadCount] = useState(0)

    useEffect(() => {
        const controller = new AbortController()

        const load = async () => {
            setIsLoading(true)
            setError('')
            try {
                const result = await request(controller.signal)
                setData(result)
            } catch (err) {
                if (controller.signal.aborted) {
                    return
                }
                setError(getErrorMessage(err))
            }
            if (controller.signal.aborted) {
                return
            }
            setIsLoading(false)
        }

        void load()
        return () => controller.abort()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [...deps, reloadCount])

    const reload = () => setReloadCount((count) => count + 1)

    return { data, error, isLoading, reload }
}
