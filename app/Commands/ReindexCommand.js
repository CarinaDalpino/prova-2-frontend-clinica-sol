import DoctorIndexService from '../Services/DoctorIndexService.js'
import rabbit from '../../database/connections/rabbit.js'
import sequelize from '../../database/connections/sequelize.js'
import initRelations from '../../database/relations.js'
import { createCommand } from '../../utils/command.js'

export default createCommand({
    name: 'reindex',
    description: 'Lê os veterinários do Postgres e despacha um SyncElasticJob por registro (quem indexa é o worker)',
    async handle() {
        initRelations()
        try {
            const total = await DoctorIndexService.reindexAll()
            console.log(`${total} SyncElasticJob(s) enviados para a fila sync-elastic.`)
            console.log('O worker indexa em seguida: docker compose logs nodeworkersyncelastic-container')
        } finally {
            await rabbit.close()
            await sequelize.close()
        }
    }
})
