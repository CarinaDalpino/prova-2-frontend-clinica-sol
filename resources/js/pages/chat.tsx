import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { getMe } from '../api/meApi'
import { Header } from '../components/Header'
import { ErrorMessage, Loading } from '../components/StatusMessage'
import { useAxios } from '../hooks/useAxios'
import { useChat } from '../hooks/useChat'
import type { User } from '../types/models'
import { mountPage } from '../utils/mountPage'

const MAX_TEXT_LENGTH = 1000

const formatTime = (iso: string): string =>
    new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

const ChatPage = () => {
    const { data: me, error: meError, isLoading, reload } = useAxios<User>((signal) => getMe(signal), [])
    const [roomId, setRoomId] = useState<number | null>(null)
    const [text, setText] = useState('')
    const { messages, online, typing, status, error, send, notifyTyping, clearError } = useChat(roomId, me?.id ?? null)

    const bottomRef = useRef<HTMLDivElement>(null)
    const textInput = useRef<HTMLInputElement>(null)

    // rola até a última mensagem
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    useEffect(() => {
        if (status === 'connected') {
            textInput.current?.focus()
        }
    }, [status])

    const handleRoom = (event: ChangeEvent<HTMLSelectElement>) => {
        const value = Number(event.target.value)
        setText('')
        setRoomId(value > 0 ? value : null)
    }

    const handleText = (event: ChangeEvent<HTMLInputElement>) => {
        setText(event.target.value)
        clearError()
        notifyTyping()
    }

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const trimmed = text.trim()
        if (!trimmed) {
            return
        }
        send(trimmed)
        setText('')
    }

    const typingNames = Object.values(typing)
    const typingLabel = typingNames.length === 1
        ? `${typingNames[0]} está digitando…`
        : `${typingNames.join(', ')} estão digitando…`

    const renderRoom = () => {
        if (roomId === null) {
            return <p className="muted">Escolha uma sala para conversar.</p>
        }
        if (status === 'connecting') {
            return <Loading text="Conectando à sala…" />
        }
        return (
            <div className="chat">
                <aside className="chat-online">
                    <h2>Online ({online.length})</h2>
                    <ul>
                        {online.map(({ userId, name }) => (
                            <li key={userId}>{name}{userId === me?.id ? ' (você)' : ''}</li>
                        ))}
                    </ul>
                </aside>
                <section className="chat-main">
                    <div className="chat-messages" aria-live="polite">
                        {messages.length === 0 && <p className="muted">Nenhuma mensagem ainda.</p>}
                        {messages.map((message) => (
                            <div
                                key={`${message.userId}|${message.createdAt}|${message.text}`}
                                className={`chat-message ${message.userId === me?.id ? 'is-mine' : ''}`}
                            >
                                <span className="chat-author">{message.userName} · {formatTime(message.createdAt)}</span>
                                <span>{message.text}</span>
                            </div>
                        ))}
                        <div ref={bottomRef} />
                    </div>
                    <p className="chat-typing" aria-live="polite">{typingNames.length > 0 ? typingLabel : '\u00a0'}</p>
                    {error && <ErrorMessage message={error} />}
                    <form className="chat-form" onSubmit={handleSubmit}>
                        <input
                            ref={textInput}
                            type="text"
                            value={text}
                            onChange={handleText}
                            maxLength={MAX_TEXT_LENGTH}
                            placeholder="Escreva uma mensagem…"
                            disabled={status !== 'connected'}
                        />
                        <button type="submit" className="button" disabled={status !== 'connected' || !text.trim()}>
                            Enviar
                        </button>
                    </form>
                </section>
            </div>
        )
    }

    const renderContent = () => {
        if (isLoading) {
            return <Loading />
        }
        if (meError) {
            return <ErrorMessage message={meError} onRetry={reload} />
        }
        const rooms = me?.doctors ?? []
        if (rooms.length === 0) {
            return (
                <p className="muted">
                    Você ainda não tem veterinários vinculados. Vincule em <a href="/my-doctors">Meus veterinários</a> para abrir uma sala.
                </p>
            )
        }
        return (
            <>
                <label className="chat-room-picker">
                    Sala
                    <select value={roomId ?? ''} onChange={handleRoom}>
                        <option value="">Escolha um veterinário…</option>
                        {rooms.map(({ id, name, specialty }) => (
                            <option key={id} value={id}>{name} · {specialty?.name ?? ''}</option>
                        ))}
                    </select>
                </label>
                {renderRoom()}
            </>
        )
    }

    return (
        <>
            <Header />
            <main className="container">
                <h1>Chat da sala</h1>
                <p className="muted">Cada sala é um veterinário. Só entra quem tem vínculo com ele.</p>
                {renderContent()}
            </main>
        </>
    )
}

mountPage(ChatPage, { isProtected: true })
