import SpecialtyService from "../../../Services/SpecialtyService.js"

export default async function ListSpecialtyController(request, response) {
    try {
        const specialties = await SpecialtyService.list(request.query)
        return response.json(specialties)
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
