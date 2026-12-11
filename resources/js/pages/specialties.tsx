import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { specialtyApi } from '../api/specialtyApi'
import { Header } from '../components/Header'
import { Pagination } from '../components/Pagination'
import { ErrorMessage, Loading } from '../components/StatusMessage'
import { Table, type Column } from '../components/Table'
import { useCrud } from '../hooks/useCrud'
import { usePaginated } from '../hooks/usePaginated'
import type { Specialty } from '../types/models'
import { getErrorMessage, getErrorStatus } from '../utils/getErrorMessage'
import { mountPage } from '../utils/mountPage'

const columns: Column<Specialty>[] = [
    { header: 'Nome', render: ({ name }) => name }
]

const getSpecialtyErrorMessage = (error: unknown): string => {
    const status = getErrorStatus(error)
    if (status === 409) {
        return 'Nome já existente, ou a especialidade ainda tem veterinários.'
    }
    return getErrorMessage(error)
}

const SpecialtiesPage = () => {
    const { data, error, isLoading, reload, page, setPage } = usePaginated<Specialty>(specialtyApi.listWithMeta)
    const { isSaving, error: saveError, setError: setSaveError, save, remove } = useCrud(specialtyApi, {
        onChanged: reload,
        getMessage: getSpecialtyErrorMessage
    })

    const [editingId, setEditingId] = useState<number | null>(null)
    const [name, setName] = useState('')
    const [formError, setFormError] = useState('')
    const nameInput = useRef<HTMLInputElement>(null)

    const resetForm = () => {
        setEditingId(null)
        setName('')
        setFormError('')
        setSaveError('')
    }

    const handleName = (event: ChangeEvent<HTMLInputElement>) => setName(event.target.value)

    const handleEdit = (specialty: Specialty) => {
        setEditingId(specialty.id)
        setName(specialty.name)
        setFormError('')
        nameInput.current?.focus()
    }

    const handleDelete = async (specialty: Specialty) => {
        const isConfirmed = window.confirm(`Excluir a especialidade "${specialty.name}"?`)
        if (!isConfirmed) {
            return
        }
        const isRemoved = await remove(specialty.id)
        if (isRemoved && editingId === specialty.id) {
            resetForm()
        }
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!name.trim()) {
            setFormError('Informe o nome da especialidade.')
            return
        }
        setFormError('')
        const isSaved = await save(editingId, { name: name.trim() })
        if (isSaved) {
            resetForm()
        }
    }

    const renderActions = (specialty: Specialty) => (
        <>
            <button type="button" className="button button-secondary" onClick={() => handleEdit(specialty)}>Editar</button>
            <button type="button" className="button button-danger" onClick={() => handleDelete(specialty)}>Excluir</button>
        </>
    )

    const renderList = () => {
        if (isLoading && !data) {
            return <Loading />
        }
        if (error) {
            return <ErrorMessage message={error} onRetry={reload} />
        }
        if (!data || data.page.data.length === 0) {
            return <p className="muted">Nenhuma especialidade cadastrada.</p>
        }
        const { next, total, data: rows } = data.page
        return (
            <>
                <Table columns={columns} rows={rows} renderActions={renderActions} />
                <Pagination page={page} next={next} total={total} onChange={setPage} />
            </>
        )
    }

    return (
        <>
            <Header />
            <main className="container">
                <div className="page-title">
                    <h1>Especialidades</h1>
                    {data?.cache && (
                        <span className={`badge badge-${data.cache.toLowerCase()}`} title="Cache Redis (X-Cache)">
                            {data.cache}
                        </span>
                    )}
                </div>
                <form className="card form form-inline" onSubmit={handleSubmit} noValidate>
                    <h2>{editingId === null ? 'Nova especialidade' : 'Editar especialidade'}</h2>
                    <label>
                        Nome
                        <input ref={nameInput} type="text" value={name} onChange={handleName} />
                    </label>
                    {(formError || saveError) && <ErrorMessage message={formError || saveError} />}
                    <div className="actions">
                        <button type="submit" className="button" disabled={isSaving}>
                            {isSaving ? 'Salvando…' : (editingId === null ? 'Cadastrar' : 'Salvar')}
                        </button>
                        {editingId !== null && (
                            <button type="button" className="button button-secondary" onClick={resetForm}>Cancelar</button>
                        )}
                    </div>
                </form>
                {renderList()}
            </main>
        </>
    )
}

mountPage(SpecialtiesPage, { isProtected: true })
