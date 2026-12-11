import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { petApi } from '../api/meApi'
import { Header } from '../components/Header'
import { Pagination } from '../components/Pagination'
import { ErrorMessage, Loading } from '../components/StatusMessage'
import { Table, type Column } from '../components/Table'
import { useCrud } from '../hooks/useCrud'
import { usePaginated } from '../hooks/usePaginated'
import type { Pet } from '../types/models'
import { mountPage } from '../utils/mountPage'

const columns: Column<Pet>[] = [
    { header: 'Nome', render: ({ name }) => name },
    { header: 'Espécie', render: ({ species }) => species },
    { header: 'Raça', render: ({ breed }) => breed ?? '—' }
]

const PetsPage = () => {
    const { data, error, isLoading, reload, page, setPage } = usePaginated<Pet>((pageNumber, limit, signal) =>
        petApi.listWithMeta(pageNumber, limit, signal)
    )
    const { isSaving, error: saveError, setError: setSaveError, save, remove } = useCrud(petApi, { onChanged: reload })

    const [editingId, setEditingId] = useState<number | null>(null)
    const [name, setName] = useState('')
    const [species, setSpecies] = useState('')
    const [breed, setBreed] = useState('')
    const [formError, setFormError] = useState('')
    const nameInput = useRef<HTMLInputElement>(null)

    const resetForm = () => {
        setEditingId(null)
        setName('')
        setSpecies('')
        setBreed('')
        setFormError('')
        setSaveError('')
    }

    const handleName = (event: ChangeEvent<HTMLInputElement>) => setName(event.target.value)
    const handleSpecies = (event: ChangeEvent<HTMLInputElement>) => setSpecies(event.target.value)
    const handleBreed = (event: ChangeEvent<HTMLInputElement>) => setBreed(event.target.value)

    const handleEdit = (pet: Pet) => {
        setEditingId(pet.id)
        setName(pet.name)
        setSpecies(pet.species)
        setBreed(pet.breed ?? '')
        setFormError('')
        nameInput.current?.focus()
    }

    const handleDelete = async (pet: Pet) => {
        const isConfirmed = window.confirm(`Excluir o pet "${pet.name}"?`)
        if (!isConfirmed) {
            return
        }
        const isRemoved = await remove(pet.id)
        if (isRemoved && editingId === pet.id) {
            resetForm()
        }
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!name.trim() || !species.trim()) {
            setFormError('Informe o nome e a espécie.')
            return
        }
        setFormError('')
        const isSaved = await save(editingId, { name: name.trim(), species: species.trim(), breed: breed.trim() || null })
        if (isSaved) {
            resetForm()
        }
    }

    const renderActions = (pet: Pet) => (
        <>
            <button type="button" className="button button-secondary" onClick={() => handleEdit(pet)}>Editar</button>
            <button type="button" className="button button-danger" onClick={() => handleDelete(pet)}>Excluir</button>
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
            return <p className="muted">Você ainda não cadastrou nenhum pet.</p>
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
                <h1>Meus pets</h1>
                <form className="card form form-inline" onSubmit={handleSubmit} noValidate>
                    <h2>{editingId === null ? 'Novo pet' : 'Editar pet'}</h2>
                    <label>
                        Nome
                        <input ref={nameInput} type="text" value={name} onChange={handleName} />
                    </label>
                    <label>
                        Espécie
                        <input type="text" value={species} onChange={handleSpecies} placeholder="Cão, Gato…" />
                    </label>
                    <label>
                        Raça
                        <input type="text" value={breed} onChange={handleBreed} />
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

mountPage(PetsPage, { isProtected: true })
