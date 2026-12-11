import SpecialtyService from "../../../Services/SpecialtyService.js"

export default async function DeleteSpecialtyController(request, response) {
    try {
        const isRemoved = await SpecialtyService.remove(request.params.id)
        if (!isRemoved) {
            return response.status(404).json({ error: "Specialty not found" })
        }
        return response.status(204).send()
    } catch (error) {
        console.error(error)
        if (error.name === "SequelizeForeignKeyConstraintError") {
            return response.status(409).json({ error: "Specialty has doctors" })
        }
        return response.status(500).json({ error: "Internal server error" })
    }
}
