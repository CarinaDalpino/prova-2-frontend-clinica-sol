import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import SpecialtyService from '../Services/SpecialtyService.js'

export default createTool({
    name: 'listar_especialidades',
    description:
        'Lista as especialidades veterinárias que a clínica atende (Cirurgia, Dermatologia, Cardiologia...). ' +
        'Use quando perguntarem "que áreas vocês atendem?" ou antes de procurar um veterinário de uma área. ' +
        'NÃO devolve veterinários: para quem atende numa área, use buscar_veterinarios com o nome da especialidade. ' +
        'Só leitura.',
    input: {
        page: z.number().int().min(1).default(1).describe('Número da página, começando em 1.'),
        limit: z.number().int().min(1).max(20).default(20).describe('Itens por página (1 a 20).')
    },
    handle: async ({ page, limit }) => {
        const result = await SpecialtyService.list({ page, limit })
        return {
            total: result.total,
            proxima: result.next,
            especialidades: result.data.map(({ id, name }) => ({ id, nome: name }))
        }
    }
})
