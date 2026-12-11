import { clientApi } from './_clientApi'
import type { ChatMessage } from '../types/chat'

export const getRoomMessages = async (roomId: number, signal?: AbortSignal): Promise<ChatMessage[]> => {
    const { data } = await clientApi.get<{ data: ChatMessage[] }>(`/me/doctors/${roomId}/messages`, { signal })
    return data.data
}
