import SpecialtyModel from "../Models/SpecialtyModel.js"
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
