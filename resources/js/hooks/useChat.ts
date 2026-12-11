import { useCallback, useEffect, useRef, useState } from 'react'
import { io, type Socket } from 'socket.io-client'
import { getRoomMessages } from '../api/chatApi'
import type { Ack, ChatMessage, ClientToServerEvents, PresenceUser, ServerToClientEvents } from '../types/chat'
import { clearAuthCookie } from '../utils/cookie'
import { getErrorMessage } from '../utils/getErrorMessage'

type ChatSocket = Socket<ServerToClientEvents, ClientToServerEvents>
type ChatStatus = 'idle' | 'connecting' | 'connected' | 'error'

const TYPING_VISIBLE_MS = 3000
const TYPING_THROTTLE_MS = 1500

const messageKey = ({ userId, createdAt, text }: ChatMessage): string => `${userId}|${createdAt}|${text}`

/** Junta histórico e mensagens ao vivo sem repetir a mesma mensagem. */
const mergeMessages = (current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] => {
    const known = new Set(current.map(messageKey))
    const fresh = incoming.filter((message) => !known.has(messageKey(message)))
    return [...current, ...fresh].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

/**
 * Conexão com uma sala de chat (um veterinário).
 * O cookie auth_token abre o túnel (withCredentials): o cliente nunca diz quem ele é.
 */
export const useChat = (roomId: number | null, currentUserId: number | null) => {
    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [online, setOnline] = useState<PresenceUser[]>([])
    const [typing, setTyping] = useState<Record<number, string>>({})
    const [status, setStatus] = useState<ChatStatus>('idle')
    const [error, setError] = useState('')

    const socketRef = useRef<ChatSocket | null>(null)
    const typingTimers = useRef(new Map<number, number>())
    const lastTypingAt = useRef(0)

    useEffect(() => {
        setMessages([])
        setOnline([])
        setTyping({})
        setError('')
        if (roomId === null || currentUserId === null) {
            setStatus('idle')
            return
        }

        setStatus('connecting')
        const controller = new AbortController()
        // só websocket (sem polling): funciona atrás de vários servidores sem sessão fixa
        const socket: ChatSocket = io({ withCredentials: true, transports: ['websocket'] })
        socketRef.current = socket
        const timers = typingTimers.current

        socket.on('connect_error', (connectError) => {
            const isAuthProblem = /Token/.test(connectError.message)
            if (isAuthProblem) {
                clearAuthCookie()
                window.location.href = '/login'
                return
            }
            setStatus('error')
            setError('Não foi possível conectar ao chat.')
        })

        socket.on('chat:presence', (payload) => {
            if (payload.roomId === roomId) {
                setOnline(payload.users)
            }
        })

        socket.on('chat:message', ({ roomId: messageRoom, message }) => {
            if (messageRoom !== roomId) {
                return
            }
            setMessages((current) => mergeMessages(current, [message]))
            // quem mandou mensagem parou de digitar
            setTyping(({ [message.userId]: _removed, ...others }) => others)
        })

        socket.on('chat:typing', ({ roomId: typingRoom, userId, userName }) => {
            const isMe = userId === currentUserId
            if (typingRoom !== roomId || isMe) {
                return
            }
            setTyping((current) => ({ ...current, [userId]: userName }))
            window.clearTimeout(timers.get(userId))
            timers.set(userId, window.setTimeout(() => {
                setTyping(({ [userId]: _expired, ...others }) => others)
            }, TYPING_VISIBLE_MS))
        })

        const handleJoin = (response: Ack) => {
            if (!response.ok) {
                setStatus('error')
                setError(response.error)
                return
            }
            setStatus('connected')
            getRoomMessages(roomId, controller.signal)
                .then((history) => setMessages((current) => mergeMessages(history, current)))
                .catch((historyError: unknown) => {
                    if (controller.signal.aborted) {
                        return
                    }
                    setError(getErrorMessage(historyError))
                })
        }

        socket.on('connect', () => socket.emit('chat:join', { roomId }, handleJoin))

        return () => {
            controller.abort()
            socket.disconnect()
            socketRef.current = null
            timers.forEach((timer) => window.clearTimeout(timer))
            timers.clear()
        }
    }, [roomId, currentUserId])

    const send = useCallback((text: string) => {
        const socket = socketRef.current
        if (!socket || roomId === null) {
            return
        }
        socket.emit('chat:message', { roomId, text }, (response) => {
            if (!response.ok) {
                setError(response.error)
            }
        })
    }, [roomId])

    // avisa que está digitando, no máximo uma vez a cada 1,5 s
    const notifyTyping = useCallback(() => {
        const socket = socketRef.current
        const now = Date.now()
        if (!socket || roomId === null || now - lastTypingAt.current < TYPING_THROTTLE_MS) {
            return
        }
        lastTypingAt.current = now
        socket.emit('chat:typing', { roomId })
    }, [roomId])

    const clearError = useCallback(() => setError(''), [])

    return { messages, online, typing, status, error, send, notifyTyping, clearError }
}
