import CacheService from "../../../Services/CacheService.js"
import SpecialtyService from "../../../Services/SpecialtyService.js"

export default async function ListSpecialtyController(request, response) {
    try {
        const key = CacheService.listKey("specialties", request.query)
        const { value, status } = await CacheService.remember(key, () => SpecialtyService.list(request.query))
        response.set("X-Cache", status)
        return response.json(value)
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
