import { useEffect, useState } from 'react'
import { addMyDoctors, getMe, removeMyDoctor } from '../api/meApi'
import { doctorApi } from '../api/doctorApi'
import { Header } from '../components/Header'
import { ErrorMessage, Loading } from '../components/StatusMessage'
import { SuccessMessage } from '../components/SuccessMessage'
import { useAxios } from '../hooks/useAxios'
import type { Doctor } from '../types/models'
import { getErrorMessage } from '../utils/getErrorMessage'
import { mountPage } from '../utils/mountPage'

type PageData = { doctors: Doctor[]; selectedIds: number[] }

const toggleDoctor = (selectedIds: number[], doctorId: number): number[] => {
    const isSelected = selectedIds.includes(doctorId)
    if (isSelected) {
        return selectedIds.filter((id) => id !== doctorId)
    }
    return [...selectedIds, doctorId]
}

// duas chamadas independentes: Promise.all
const loadPageData = async (signal: AbortSignal): Promise<PageData> => {
    const [doctors, me] = await Promise.all([doctorApi.listAll(signal), getMe(signal)])
    return { doctors, selectedIds: me.doctors.map(({ id }) => id) }
}

const MyDoctorsPage = () => {
    const { data, error, isLoading, reload } = useAxios<PageData>(loadPageData, [])
    const [selectedIds, setSelectedIds] = useState<number[]>([])
    const [savedIds, setSavedIds] = useState<number[]>([])
    const [formError, setFormError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        if (!data) {
            return
        }
        setSelectedIds(data.selectedIds)
        setSavedIds(data.selectedIds)
    }, [data])

    const handleToggle = (doctorId: number) => {
        setSuccessMessage('')
        setSelectedIds((current) => toggleDoctor(current, doctorId))
    }

    const handleSave = async () => {
        const toAdd = selectedIds.filter((id) => !savedIds.includes(id))
        const toRemove = savedIds.filter((id) => !selectedIds.includes(id))
        if (toAdd.length === 0 && toRemove.length === 0) {
            setFormError('')
            setSuccessMessage('Nada para salvar.')
            return
        }
        setFormError('')
        setSuccessMessage('')
        setIsSaving(true)
        try {
            const requests: Promise<unknown>[] = toRemove.map(removeMyDoctor)
            if (toAdd.length > 0) {
                requests.push(addMyDoctors(toAdd))
            }
            await Promise.all(requests)
            setSuccessMessage('Veterinários atualizados.')
            reload()
        } catch (err) {
            setFormError(getErrorMessage(err))
        }
        setIsSaving(false)
    }

    const renderContent = () => {
        if (isLoading && !data) {
            return <Loading />
        }
        if (error) {
            return <ErrorMessage message={error} onRetry={reload} />
        }
        if (!data || data.doctors.length === 0) {
            return <p className="muted">Nenhum veterinário cadastrado.</p>
        }
        return (
            <section className="card form">
                <ul className="checklist">
                    {data.doctors.map(({ id, name, specialty }) => (
                        <li key={id}>
                            <label>
                                <input
                                    type="checkbox"
                                    checked={selectedIds.includes(id)}
                                    onChange={() => handleToggle(id)}
                                />
                                <span>{name}</span>
                                <span className="muted">{specialty?.name ?? ''}</span>
                            </label>
                        </li>
                    ))}
                </ul>
                {formError && <ErrorMessage message={formError} />}
                {successMessage && <SuccessMessage message={successMessage} />}
                <button type="button" className="button" onClick={handleSave} disabled={isSaving}>
                    {isSaving ? 'Salvando…' : 'Salvar'}
                </button>
            </section>
        )
    }

    return (
        <>
            <Header />
            <main className="container narrow">
                <h1>Meus veterinários</h1>
                <p className="muted">Marque os veterinários que atendem os seus pets. Só quem está marcado entra na sala de chat dele.</p>
                {renderContent()}
            </main>
        </>
    )
}

mountPage(MyDoctorsPage, { isProtected: true })
