import DoctorElasticService from './DoctorElasticService.js'
import DoctorModel from '../Models/DoctorModel.js'
import SpecialtyModel from '../Models/SpecialtyModel.js'
import { getPagination, buildPaginated } from '../../utils/pagination.js'

/** Busca no Elasticsearch (ids por relevância) + dados completos do Postgres (fonte da verdade). */
const DoctorSearchService = {
    async search(q, query) {
        const { page, limit } = getPagination(query)
        const { total, ids } = await DoctorElasticService.searchIds(q, { page, limit })
        if (ids.length === 0) {
            return buildPaginated({ page, limit, total, data: [] })
        }
        const doctors = await DoctorModel.findAll({
            where: { id: ids },
            include: [{ model: SpecialtyModel, as: 'specialty' }]
        })
        // mantém a ordem de relevância que veio do Elastic
        const byId = new Map(doctors.map((doctor) => [doctor.id, doctor]))
        const data = ids.map((id) => byId.get(id)).filter(Boolean)
        return buildPaginated({ page, limit, total, data })
    }
}

export default DoctorSearchService
