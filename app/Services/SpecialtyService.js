import SpecialtyModel from "../Models/SpecialtyModel.js"
import DoctorModel from "../Models/DoctorModel.js"
import DoctorIndexService from "./DoctorIndexService.js"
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
        return SpecialtyModel.create({ name })
    },

    async update(id, { name }) {
        const specialty = await SpecialtyModel.findByPk(id)
        if (!specialty) {
            return null
        }
        specialty.name = name
        await specialty.save()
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
        return true
    }
}

export default SpecialtyService
