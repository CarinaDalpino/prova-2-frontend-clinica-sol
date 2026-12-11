import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import ChatService from '../Services/ChatService.js'

export default createTool({
    name: 'ultimas_mensagens_da_sala',
    description:
        'Mostra as últimas mensagens do chat da sala de um veterinário (cada sala é um veterinário), ' +
        'da mais antiga para a mais nova, com o nome de quem escreveu e a hora. ' +
        'Use quando perguntarem "o que andam falando com o doutor X?" ou "qual foi a última conversa?". ' +
        'NÃO use para saber quem é o veterinário (use buscar_veterinarios) nem para listar a equipe (use listar_veterinarios). ' +
        'Precisa do id do veterinário: se só tiver o nome, descubra o id antes com buscar_veterinarios. ' +
        'Só leitura: não envia nem apaga mensagens.',
    input: {
        doctor_id: z.number().int().min(1).describe('Id do veterinário dono da sala (veja buscar_veterinarios).'),
        limit: z.number().int().min(1).max(50).default(10).describe('Quantas mensagens no máximo (1 a 50).')
    },
    handle: async ({ doctor_id, limit }) => {
        const messages = await ChatService.recentMessages(doctor_id, limit)
        return {
            sala: doctor_id,
            total: messages.length,
            mensagens: messages.map(({ userName, text, createdAt }) => ({ autor: userName, texto: text, quando: createdAt }))
        }
    }
})
