import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { searchDoctors } from '../api/searchApi'
import { Header } from '../components/Header'
import { Pagination } from '../components/Pagination'
import { ErrorMessage, Loading } from '../components/StatusMessage'
import { Table, type Column } from '../components/Table'
import { useAxios } from '../hooks/useAxios'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import type { Paginated } from '../types/api'
import type { Doctor } from '../types/models'
import { mountPage } from '../utils/mountPage'

const PAGE_SIZE = 10
const DEBOUNCE_MS = 300

const columns: Column<Doctor>[] = [
    { header: 'Nome', render: ({ name }) => name },
    { header: 'CRMV', render: ({ crmv }) => crmv },
    { header: 'Especialidade', render: ({ specialty }) => specialty?.name ?? '—' }
]

const SearchPage = () => {
    const [text, setText] = useState('')
    const [page, setPage] = useState(1)
    const queryInput = useRef<HTMLInputElement>(null)

    // só busca ~300 ms depois da última tecla
    const query = useDebouncedValue(text.trim(), DEBOUNCE_MS)

    const { data, error, isLoading, reload } = useAxios<Paginated<Doctor> | null>(
        async (signal) => {
            if (!query) {
                return null
            }
            return searchDoctors(query, page, PAGE_SIZE, signal)
        },
        [query, page]
    )

    useEffect(() => {
        queryInput.current?.focus()
    }, [])

    // novo termo volta para a página 1
    useEffect(() => {
        setPage(1)
    }, [query])

    const handleText = (event: ChangeEvent<HTMLInputElement>) => setText(event.target.value)

    const renderResults = () => {
        if (!query) {
            return <p className="muted">Digite o nome, o CRMV ou a especialidade. A busca tolera erros de digitação.</p>
        }
        if (isLoading) {
            return <Loading text="Buscando…" />
        }
        if (error) {
            return <ErrorMessage message={error} onRetry={reload} />
        }
        if (!data || data.data.length === 0) {
            return <p className="muted">Nenhum resultado para “{query}”.</p>
        }
        return (
            <>
                <Table columns={columns} rows={data.data} />
                <Pagination page={page} next={data.next} total={data.total} onChange={setPage} />
            </>
        )
    }

    return (
        <>
            <Header />
            <main className="container">
                <h1>Busca de veterinários</h1>
                <input
                    ref={queryInput}
                    className="search-input"
                    type="search"
                    placeholder="Ex.: dermatolgia, Helena, 10003…"
                    value={text}
                    onChange={handleText}
                    aria-label="Buscar veterinários"
                />
                {renderResults()}
            </main>
        </>
    )
}

mountPage(SearchPage, { isProtected: true })
