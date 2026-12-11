import SpecialtyModel from "../Models/SpecialtyModel.js"
import DoctorModel from "../Models/DoctorModel.js"
import DoctorIndexService from "./DoctorIndexService.js"
import CacheService from "./CacheService.js"
import { getPagination, buildPaginated } from "../../utils/pagination.js"

const SpecialtyService = {
    async list(query) {
        const { page, limit, offset } = getPagination(query)
        const { rows, count } = await SpecialtyModel.findAndCountAll({
            order: [["id", "ASC"]],
            limit,
            offset
        })
        return buildPaginated({ page, limit, total: count, data: rows })
    },

    async find(id) {
        return SpecialtyModel.findByPk(id)
    },

    async create({ name }) {
        const specialty = await SpecialtyModel.create({ name })
        await CacheService.invalidate("specialties")
        return specialty
    },

    async update(id, { name }) {
        const specialty = await SpecialtyModel.findByPk(id)
        if (!specialty) {
            return null
        }
        specialty.name = name
        await specialty.save()
        // a listagem de veterinários mostra o nome da especialidade
        await CacheService.invalidate("specialties")
        await CacheService.invalidate("doctors")
        // o nome da especialidade está no índice dos veterinários dela
        const doctors = await DoctorModel.findAll({ where: { id_specialty: specialty.id }, attributes: ["id"] })
        await DoctorIndexService.dispatchSyncMany(doctors.map((doctor) => doctor.id))
        return specialty
    },

    async remove(id) {
        const specialty = await SpecialtyModel.findByPk(id)
        if (!specialty) {
            return false
        }
        await specialty.destroy()
        await CacheService.invalidate("specialties")
        return true
    }
}

export default SpecialtyService
