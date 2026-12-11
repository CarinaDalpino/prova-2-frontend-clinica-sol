import { doctorApi } from '../api/doctorApi'
import { Header } from '../components/Header'
import { Pagination } from '../components/Pagination'
import { ErrorMessage, Loading } from '../components/StatusMessage'
import { Table, type Column } from '../components/Table'
import { usePaginated } from '../hooks/usePaginated'
import type { Doctor } from '../types/models'
import { mountPage } from '../utils/mountPage'

const columns: Column<Doctor>[] = [
    { header: 'Nome', render: ({ name }) => name },
    { header: 'CRMV', render: ({ crmv }) => crmv },
    { header: 'Especialidade', render: ({ specialty }) => specialty?.name ?? '—' }
]

const DoctorsPage = () => {
    const { data, error, isLoading, reload, page, setPage } = usePaginated<Doctor>(doctorApi.listWithMeta)

    const renderContent = () => {
        if (isLoading) {
            return <Loading />
        }
        if (error) {
            return <ErrorMessage message={error} onRetry={reload} />
        }
        if (!data || data.page.data.length === 0) {
            return <p className="muted">Nenhum veterinário cadastrado.</p>
        }
        const { next, total, data: rows } = data.page
        return (
            <>
                <Table columns={columns} rows={rows} />
                <Pagination page={page} next={next} total={total} onChange={setPage} />
            </>
        )
    }

    return (
        <>
            <Header />
            <main className="container">
                <div className="page-title">
                    <h1>Veterinários</h1>
                    {data?.cache && (
                        <span className={`badge badge-${data.cache.toLowerCase()}`} title="Cache Redis (X-Cache)">
                            {data.cache}
                        </span>
                    )}
                </div>
                {renderContent()}
            </main>
        </>
    )
}

mountPage(DoctorsPage, { isProtected: true })
