import { useEffect, useState } from 'react'

/** Devolve `value` só depois de `delayMs` sem mudar (debounce). */
export const useDebouncedValue = <T>(value: T, delayMs = 300): T => {
    const [debounced, setDebounced] = useState<T>(value)

    useEffect(() => {
        const timer = window.setTimeout(() => setDebounced(value), delayMs)
        return () => window.clearTimeout(timer)
    }, [value, delayMs])

    return debounced
}
