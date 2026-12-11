import { useState } from 'react'
import type { CrudApi } from '../api/createCrudApi'
import { getErrorMessage } from '../utils/getErrorMessage'

type UseCrudOptions = {
    onChanged: () => void
    getMessage?: (error: unknown) => string
}

/** Criar, editar e excluir com estado de envio e erro, para qualquer entidade. */
export const useCrud = <T extends { id: number }, TCreate>(api: CrudApi<T, TCreate>, options: UseCrudOptions) => {
    const { onChanged, getMessage = getErrorMessage } = options
    const [isSaving, setIsSaving] = useState(false)
    const [error, setError] = useState('')

    const run = async (action: () => Promise<unknown>): Promise<boolean> => {
        setIsSaving(true)
        setError('')
        try {
            await action()
            onChanged()
            setIsSaving(false)
            return true
        } catch (err) {
            setError(getMessage(err))
        }
        setIsSaving(false)
        return false
    }

    const save = (id: number | null, body: TCreate) => run(() => (id === null ? api.create(body) : api.update(id, body)))
    const remove = (id: number) => run(() => api.remove(id))

    return { isSaving, error, setError, save, remove }
}
