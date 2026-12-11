import bcrypt from "bcrypt"
import UserModel from "../Models/UserModel.js"
import DoctorModel from "../Models/DoctorModel.js"
import DoctorUserModel from "../Models/DoctorUserModel.js"
import SpecialtyModel from "../Models/SpecialtyModel.js"
import PetModel from "../Models/PetModel.js"
import { getPagination, buildPaginated } from "../../utils/pagination.js"

const doctorInclude = { model: DoctorModel, as: "doctors", through: { attributes: [] }, include: [{ model: SpecialtyModel, as: "specialty" }] }
const petInclude = { model: PetModel, as: "pets" }

const UserService = {
    async find(id) {
        return UserModel.findByPk(id, { include: [doctorInclude, petInclude] })
    },

    async create({ name, email, password }) {
        const hashedPassword = await bcrypt.hash(password, 10)
        return UserModel.create({ name, email, password: hashedPassword })
    },

    async update(id, { name, email, password }) {
        const user = await UserModel.findByPk(id)
        if (!user) {
            return null
        }
        user.name = name
        user.email = email
        if (password) {
            user.password = await bcrypt.hash(password, 10)
        }
        await user.save()
        return this.find(id)
    },

    async setPicture(id, fileName) {
        const user = await UserModel.findByPk(id)
        if (!user) {
            return null
        }
        user.picture = fileName
        await user.save()
        return user
    },

    async remove(id) {
        const user = await UserModel.findByPk(id)
        if (!user) {
            return false
        }
        await user.destroy()
        return true
    },

    /** NxN: veterinários do tutor */
    async listDoctors(userId, query) {
        const { page, limit, offset } = getPagination(query)
        const { rows, count } = await DoctorModel.findAndCountAll({
            include: [
                { model: SpecialtyModel, as: "specialty" },
                { model: UserModel, as: "users", where: { id: userId }, attributes: [], through: { attributes: [] } }
            ],
            order: [["id", "ASC"]],
            limit,
            offset,
            distinct: true
        })
        return buildPaginated({ page, limit, total: count, data: rows })
    },

    async addDoctors(userId, doctorIds) {
        const existing = await DoctorModel.findAll({ where: { id: doctorIds }, attributes: ["id"] })
        const validIds = existing.map((doctor) => doctor.id)
        for (const id_doctor of validIds) {
            await DoctorUserModel.findOrCreate({
                where: { id_user: userId, id_doctor },
                defaults: { id_user: userId, id_doctor }
            })
        }
        return { added: validIds, ignored: doctorIds.filter((id) => !validIds.includes(id)) }
    },

    async removeDoctor(userId, doctorId) {
        const removed = await DoctorUserModel.destroy({ where: { id_user: userId, id_doctor: doctorId } })
        return removed > 0
    },

    async hasDoctor(userId, doctorId) {
        const count = await DoctorUserModel.count({ where: { id_user: userId, id_doctor: doctorId } })
        return count > 0
    }
}

export default UserService
