type PaginationProps = {
    page: number
    next: number | null
    total: number
    onChange: (page: number) => void
}

export const Pagination = ({ page, next, total, onChange }: PaginationProps) => {
    const handlePrevious = () => onChange(page - 1)
    const handleNext = () => {
        if (next === null) {
            return
        }
        onChange(next)
    }

    return (
        <nav className="pagination" aria-label="Paginação">
            <button type="button" className="button button-secondary" onClick={handlePrevious} disabled={page <= 1}>
                Anterior
            </button>
            <span>Página {page} · {total} registros</span>
            <button type="button" className="button button-secondary" onClick={handleNext} disabled={next === null}>
                Próxima
            </button>
        </nav>
    )
}
