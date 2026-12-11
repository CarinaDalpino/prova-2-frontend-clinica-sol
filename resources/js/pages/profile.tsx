import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { getMe, updateMe } from '../api/meApi'
import { Header } from '../components/Header'
import { ErrorMessage, Loading } from '../components/StatusMessage'
import { SuccessMessage } from '../components/SuccessMessage'
import { useAxios } from '../hooks/useAxios'
import type { User } from '../types/models'
import { getErrorMessage, getErrorStatus } from '../utils/getErrorMessage'
import { mountPage } from '../utils/mountPage'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 6

const ProfilePage = () => {
    const { data, error, isLoading, reload } = useAxios<User>((signal) => getMe(signal), [])
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [formError, setFormError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')
    const [isSaving, setIsSaving] = useState(false)
    const nameInput = useRef<HTMLInputElement>(null)

    // preenche o formulário quando o perfil chega (e foca o primeiro campo)
    useEffect(() => {
        if (!data) {
            return
        }
        setName(data.name)
        setEmail(data.email)
        nameInput.current?.focus()
    }, [data])

    const validate = (): string => {
        if (!name.trim()) {
            return 'Informe o seu nome.'
        }
        if (!EMAIL_PATTERN.test(email)) {
            return 'Informe um e-mail válido.'
        }
        if (password && password.length < MIN_PASSWORD_LENGTH) {
            return `A nova senha precisa ter ao menos ${MIN_PASSWORD_LENGTH} caracteres.`
        }
        return ''
    }

    const handleName = (event: ChangeEvent<HTMLInputElement>) => setName(event.target.value)
    const handleEmail = (event: ChangeEvent<HTMLInputElement>) => setEmail(event.target.value)
    const handlePassword = (event: ChangeEvent<HTMLInputElement>) => setPassword(event.target.value)

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setSuccessMessage('')
        const validationError = validate()
        if (validationError) {
            setFormError(validationError)
            return
        }
        setFormError('')
        setIsSaving(true)
        try {
            await updateMe({ name: name.trim(), email, ...(password ? { password } : {}) })
            setPassword('')
            setSuccessMessage('Perfil atualizado com sucesso.')
            reload()
        } catch (err) {
            const isEmailTaken = getErrorStatus(err) === 409
            setFormError(isEmailTaken ? 'Este e-mail já está em uso.' : getErrorMessage(err))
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
        return (
            <form className="card form" onSubmit={handleSubmit} noValidate>
                <label>
                    Nome
                    <input ref={nameInput} type="text" value={name} onChange={handleName} />
                </label>
                <label>
                    E-mail
                    <input type="email" value={email} onChange={handleEmail} />
                </label>
                <label>
                    Nova senha <span className="muted">(deixe em branco para manter)</span>
                    <input type="password" value={password} onChange={handlePassword} autoComplete="new-password" />
                </label>
                {formError && <ErrorMessage message={formError} />}
                {successMessage && <SuccessMessage message={successMessage} />}
                <button type="submit" className="button" disabled={isSaving}>
                    {isSaving ? 'Salvando…' : 'Salvar'}
                </button>
                <p className="muted">
                    {data?.pets.length ?? 0} pet(s) · {data?.doctors.length ?? 0} veterinário(s) vinculado(s)
                </p>
            </form>
        )
    }

    return (
        <>
            <Header />
            <main className="container narrow">
                <h1>Meu perfil</h1>
                {renderContent()}
            </main>
        </>
    )
}

mountPage(ProfilePage, { isProtected: true })
