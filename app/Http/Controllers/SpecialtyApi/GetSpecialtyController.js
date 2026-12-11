import SpecialtyService from "../../../Services/SpecialtyService.js"

export default async function GetSpecialtyController(request, response) {
    try {
        const specialty = await SpecialtyService.find(request.params.id)
        if (!specialty) {
            return response.status(404).json({ error: "Specialty not found" })
        }
        return response.json(specialty)
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
