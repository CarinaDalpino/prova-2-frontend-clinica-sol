import bcrypt from "bcrypt"
import UserModel from "../Models/UserModel.js"
import { getPagination, buildPaginated } from "../../utils/pagination.js"

const UserService = {
    async list(query) {
        const { page, limit, offset } = getPagination(query)
        const { rows, count } = await UserModel.findAndCountAll({
            order: [["id", "ASC"]],
            limit,
            offset
        })
        return buildPaginated({ page, limit, total: count, data: rows })
    },

    async find(id) {
        return UserModel.findByPk(id)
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
        return user
    },

    async remove(id) {
        const user = await UserModel.findByPk(id)
        if (!user) {
            return false
        }
        await user.destroy()
        return true
    }
}

export default UserService
