import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { login, register } from '../api/authApi'
import { ErrorMessage } from '../components/StatusMessage'
import { hasAuthCookie, setAuthCookie } from '../utils/cookie'
import { getErrorMessage, getErrorStatus } from '../utils/getErrorMessage'
import { mountPage } from '../utils/mountPage'

type Mode = 'login' | 'register'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 6

const LoginPage = () => {
    const [mode, setMode] = useState<Mode>('login')
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const emailInput = useRef<HTMLInputElement>(null)

    const isRegister = mode === 'register'

    useEffect(() => {
        if (hasAuthCookie()) {
            window.location.href = '/doctors'
            return
        }
        emailInput.current?.focus()
    }, [])

    const validate = (): string => {
        if (isRegister && !name.trim()) {
            return 'Informe o seu nome.'
        }
        if (!EMAIL_PATTERN.test(email)) {
            return 'Informe um e-mail válido.'
        }
        if (password.length < MIN_PASSWORD_LENGTH) {
            return `A senha precisa ter ao menos ${MIN_PASSWORD_LENGTH} caracteres.`
        }
        return ''
    }

    const handleName = (event: ChangeEvent<HTMLInputElement>) => setName(event.target.value)
    const handleEmail = (event: ChangeEvent<HTMLInputElement>) => setEmail(event.target.value)
    const handlePassword = (event: ChangeEvent<HTMLInputElement>) => setPassword(event.target.value)

    const handleToggleMode = () => {
        setError('')
        setMode(isRegister ? 'login' : 'register')
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const validationError = validate()
        if (validationError) {
            setError(validationError)
            return
        }
        setError('')
        setIsLoading(true)
        try {
            if (isRegister) {
                await register({ name: name.trim(), email, password })
            }
            const { token, expires_in } = await login(email, password)
            setAuthCookie(token, expires_in)
            window.location.href = '/doctors'
            return
        } catch (err) {
            const isInvalidCredentials = getErrorStatus(err) === 401
            setError(isInvalidCredentials ? 'E-mail ou senha inválidos.' : getErrorMessage(err))
        }
        setIsLoading(false)
    }

    return (
        <main className="auth">
            <form className="card auth-card" onSubmit={handleSubmit} noValidate>
                <h1>Clínica Veterinária Sol</h1>
                <p className="muted">{isRegister ? 'Crie a sua conta de tutor' : 'Entre na sua conta'}</p>

                {isRegister && (
                    <label>
                        Nome
                        <input type="text" value={name} onChange={handleName} autoComplete="name" />
                    </label>
                )}
                <label>
                    E-mail
                    <input ref={emailInput} type="email" value={email} onChange={handleEmail} autoComplete="email" />
                </label>
                <label>
                    Senha
                    <input
                        type="password"
                        value={password}
                        onChange={handlePassword}
                        autoComplete={isRegister ? 'new-password' : 'current-password'}
                    />
                </label>

                {error && <ErrorMessage message={error} />}

                <button type="submit" className="button" disabled={isLoading}>
                    {isLoading ? 'Enviando…' : (isRegister ? 'Criar conta' : 'Entrar')}
                </button>
                <button type="button" className="link-button" onClick={handleToggleMode}>
                    {isRegister ? 'Já tenho conta' : 'Criar uma conta'}
                </button>
            </form>
        </main>
    )
}

mountPage(LoginPage, { isProtected: false })
