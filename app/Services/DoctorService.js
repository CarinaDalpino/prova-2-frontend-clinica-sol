import DoctorModel from "../Models/DoctorModel.js"
import SpecialtyModel from "../Models/SpecialtyModel.js"
import DoctorIndexService from "./DoctorIndexService.js"
import CacheService from "./CacheService.js"
import { getPagination, buildPaginated } from "../../utils/pagination.js"

const include = [{ model: SpecialtyModel, as: "specialty" }]

const DoctorService = {
    /** Versão enxuta do veterinário, para quem não precisa de timestamps (ex.: Tools do MCP). */
    summarize(doctor) {
        return {
            id: doctor.id,
            nome: doctor.name,
            crmv: doctor.crmv,
            especialidade: doctor.specialty?.name ?? null
        }
    },

    async list(query) {
        const { page, limit, offset } = getPagination(query)
        const { rows, count } = await DoctorModel.findAndCountAll({
            include,
            order: [["id", "ASC"]],
            limit,
            offset,
            distinct: true
        })
        return buildPaginated({ page, limit, total: count, data: rows })
    },

    async find(id) {
        return DoctorModel.findByPk(id, { include })
    },

    async create({ name, crmv, id_specialty }) {
        const doctor = await DoctorModel.create({ name, crmv, id_specialty })
        await CacheService.invalidate("doctors")
        await DoctorIndexService.dispatchSync(doctor.id)
        return DoctorModel.findByPk(doctor.id, { include })
    },

    async update(id, { name, crmv, id_specialty }) {
        const doctor = await DoctorModel.findByPk(id)
        if (!doctor) {
            return null
        }
        doctor.name = name
        doctor.crmv = crmv
        doctor.id_specialty = id_specialty
        await doctor.save()
        await CacheService.invalidate("doctors")
        await DoctorIndexService.dispatchSync(doctor.id)
        return DoctorModel.findByPk(id, { include })
    },

    async setPicture(id, fileName) {
        const doctor = await DoctorModel.findByPk(id)
        if (!doctor) {
            return null
        }
        doctor.picture = fileName
        await doctor.save()
        await CacheService.invalidate("doctors")
        return DoctorModel.findByPk(id, { include })
    },

    async remove(id) {
        const doctor = await DoctorModel.findByPk(id)
        if (!doctor) {
            return false
        }
        await doctor.destroy()
        await CacheService.invalidate("doctors")
        await DoctorIndexService.dispatchSync(doctor.id)
        return true
    }
}

export default DoctorService
