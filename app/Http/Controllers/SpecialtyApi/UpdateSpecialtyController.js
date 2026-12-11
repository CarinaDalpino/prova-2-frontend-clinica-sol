import SpecialtyService from "../../../Services/SpecialtyService.js"

export default async function UpdateSpecialtyController(request, response) {
    try {
        const { name } = request.body
        if (!name) {
            return response.status(400).json({ error: "name obrigatório!" })
        }
        const specialty = await SpecialtyService.update(request.params.id, { name })
        if (!specialty) {
            return response.status(404).json({ error: "Specialty not found" })
        }
        return response.json(specialty)
    } catch (error) {
        console.error(error)
        if (error.name === "SequelizeUniqueConstraintError") {
            return response.status(409).json({ error: "Specialty already exists" })
        }
        return response.status(500).json({ error: "Internal server error" })
    }
}
