import { createJob } from '../../utils/job.js'
import DoctorElasticService from '../Services/DoctorElasticService.js'

/**
 * Fila sync-elastic. Disparado ao criar, editar ou excluir um veterinário (e pelo reindex).
 * O payload carrega só o id; o Service lê o estado atual no Postgres e espelha no Elastic.
 */
export default createJob({
    name: 'SyncElasticJob',
    handle: async (payload) => {
        const { id } = payload
        const result = await DoctorElasticService.sync(id)
        console.log(`SyncElasticJob: veterinário ${id} sincronizado no Elasticsearch (${result})`)
    }
})
