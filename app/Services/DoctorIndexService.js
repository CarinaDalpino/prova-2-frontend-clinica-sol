import SyncElasticJob from '../Jobs/SyncElasticJob.js'
import DoctorModel from '../Models/DoctorModel.js'
import { QUEUES } from '../../utils/queues.js'

/**
 * A API e o comando reindex NUNCA escrevem no Elasticsearch: só entregam o
 * SyncElasticJob na fila. Sem o worker no ar, o índice não se atualiza.
 */
const DoctorIndexService = {
    /** Falha ao enfileirar não derruba a requisição: o `reindex` repõe o que faltar. */
    async dispatchSync(doctorId) {
        try {
            await SyncElasticJob.dispatch(QUEUES.SYNC_ELASTIC, { id: doctorId })
        } catch (error) {
            console.error(`Não foi possível enfileirar o SyncElasticJob do veterinário ${doctorId}:`, error.message)
        }
    },

    async dispatchSyncMany(doctorIds) {
        for (const id of doctorIds) {
            await this.dispatchSync(id)
        }
    },

    /** Command reindex: um SyncElasticJob por registro do Postgres. */
    async reindexAll() {
        const doctors = await DoctorModel.findAll({ attributes: ['id'], order: [['id', 'ASC']] })
        const ids = doctors.map(({ id }) => id)
        await this.dispatchSyncMany(ids)
        return ids.length
    }
}

export default DoctorIndexService
