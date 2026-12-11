import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import DoctorService from '../Services/DoctorService.js'

export default createTool({
    name: 'listar_veterinarios',
    description:
        'Lista os veterinários cadastrados na clínica, em ordem de cadastro, com paginação. ' +
        'Use quando pedirem "todos os veterinários", "a equipe" ou "quantos veterinários temos". ' +
        'NÃO use quando houver um nome, CRMV ou especialidade para procurar (use buscar_veterinarios). ' +
        'Só leitura. Devolve o total, a próxima página (null no fim) e nome, CRMV e especialidade de cada um.',
    input: {
        page: z.number().int().min(1).default(1).describe('Número da página, começando em 1.'),
        limit: z.number().int().min(1).max(20).default(10).describe('Itens por página (1 a 20).')
    },
    handle: async ({ page, limit }) => {
        const result = await DoctorService.list({ page, limit })
        return {
            pagina: result.page,
            total: result.total,
            proxima: result.next,
            veterinarios: result.data.map((doctor) => DoctorService.summarize(doctor))
        }
    }
})
