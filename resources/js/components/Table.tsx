import type { ReactNode } from 'react'

export type Column<T> = {
    header: string
    render: (row: T) => ReactNode
}

type TableProps<T extends { id: number }> = {
    columns: Column<T>[]
    rows: T[]
    renderActions?: (row: T) => ReactNode
}

/** Tabela genérica: serve para qualquer entidade com `id`. */
export const Table = <T extends { id: number }>({ columns, rows, renderActions }: TableProps<T>) => (
    <table className="table">
        <thead>
            <tr>
                {columns.map(({ header }) => <th key={header}>{header}</th>)}
                {renderActions && <th>Ações</th>}
            </tr>
        </thead>
        <tbody>
            {rows.map((row) => (
                <tr key={row.id}>
                    {columns.map(({ header, render }) => <td key={header}>{render(row)}</td>)}
                    {renderActions && <td className="actions">{renderActions(row)}</td>}
                </tr>
            ))}
        </tbody>
    </table>
)
