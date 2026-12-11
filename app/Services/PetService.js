import PetModel from "../Models/PetModel.js"
import { getPagination, buildPaginated } from "../../utils/pagination.js"

// todo método recebe o userId do TOKEN: o dono nunca vem do cliente
const PetService = {
    async list(userId, query) {
        const { page, limit, offset } = getPagination(query)
        const { rows, count } = await PetModel.findAndCountAll({
            where: { id_user: userId },
            order: [["id", "ASC"]],
            limit,
            offset
        })
        return buildPaginated({ page, limit, total: count, data: rows })
    },

    async create(userId, { name, species, breed }) {
        return PetModel.create({ id_user: userId, name, species, breed: breed ?? null })
    },

    async update(userId, id, { name, species, breed }) {
        const pet = await PetModel.findOne({ where: { id, id_user: userId } })
        if (!pet) {
            return null
        }
        pet.name = name
        pet.species = species
        pet.breed = breed ?? null
        await pet.save()
        return pet
    },

    async remove(userId, id) {
        const pet = await PetModel.findOne({ where: { id, id_user: userId } })
        if (!pet) {
            return false
        }
        await pet.destroy()
        return true
    }
}

export default PetService
