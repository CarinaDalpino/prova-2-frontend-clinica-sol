import { useState } from 'react'
import { doctorApi } from '../api/doctorApi'
import { Header } from '../components/Header'
import { Pagination } from '../components/Pagination'
import { ErrorMessage, Loading } from '../components/StatusMessage'
import { useAxios } from '../hooks/useAxios'
import type { ListResult } from '../types/api'
import type { Doctor } from '../types/models'
import { mountPage } from '../utils/mountPage'

const PAGE_SIZE = 10

const DoctorsPage = () => {
    const [page, setPage] = useState(1)
    const { data, error, isLoading, reload } = useAxios<ListResult<Doctor>>(
        (signal) => doctorApi.listWithMeta(page, PAGE_SIZE, signal),
        [page]
    )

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
        const { page: paginated } = data
        return (
            <>
                <table className="table">
                    <thead>
                        <tr>
                            <th>Nome</th>
                            <th>CRMV</th>
                            <th>Especialidade</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginated.data.map(({ id, name, crmv, specialty }) => (
                            <tr key={id}>
                                <td>{name}</td>
                                <td>{crmv}</td>
                                <td>{specialty?.name ?? '—'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <Pagination page={paginated.page} next={paginated.next} total={paginated.total} onChange={setPage} />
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
