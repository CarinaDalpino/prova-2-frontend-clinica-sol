import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import DoctorSearchService from '../Services/DoctorSearchService.js'
import DoctorService from '../Services/DoctorService.js'

export default createTool({
    name: 'buscar_veterinarios',
    description:
        'Busca veterinários da Clínica Veterinária Sol por TEXTO LIVRE: nome, CRMV ou especialidade ' +
        '(aceita erro de digitação, como "dermatolgia"). Use quando a pergunta citar um nome, um CRMV ou um ' +
        'assunto, por exemplo "tem algum dermatologista?" ou "quem é a doutora Helena?". ' +
        'NÃO use para listar todos os veterinários (use listar_veterinarios) nem para ver conversas. ' +
        'Só leitura. Devolve nome, CRMV e especialidade, do mais ao menos relevante.',
    input: {
        q: z.string().min(1).describe('Texto da busca: parte do nome, CRMV ou especialidade. Ex.: "cirurgia".'),
        limit: z.number().int().min(1).max(10).default(5).describe('Quantos resultados no máximo (1 a 10).')
    },
    handle: async ({ q, limit }) => {
        const result = await DoctorSearchService.search(q, { page: 1, limit })
        return {
            total: result.total,
            veterinarios: result.data.map((doctor) => DoctorService.summarize(doctor))
        }
    }
})
