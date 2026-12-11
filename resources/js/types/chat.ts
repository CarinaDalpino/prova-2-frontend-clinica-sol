export type ChatMessage = {
    id?: number
    roomId: number
    userId: number
    userName: string
    text: string
    createdAt: string
}

export type PresenceUser = {
    userId: number
    name: string
}

/** Resposta de cada Event (callback do Socket.IO) */
export type Ack = { ok: true } | { ok: false; error: string }

/** O que o navegador envia: os 3 Events do servidor */
export interface ClientToServerEvents {
    'chat:join': (payload: { roomId: number }, ack: (response: Ack) => void) => void
    'chat:message': (payload: { roomId: number; text: string }, ack: (response: Ack) => void) => void
    'chat:typing': (payload: { roomId: number }, ack?: (response: Ack) => void) => void
}

/** O que o navegador recebe do exchange (entregue pelo servidor websocket à sala) */
export interface ServerToClientEvents {
    'chat:presence': (payload: { roomId: number; users: PresenceUser[] }) => void
    'chat:message': (payload: { roomId: number; message: ChatMessage }) => void
    'chat:typing': (payload: { roomId: number; userId: number; userName: string }) => void
}
