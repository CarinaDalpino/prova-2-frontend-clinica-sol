import CacheService from "../../../Services/CacheService.js"
import DoctorService from "../../../Services/DoctorService.js"

export default async function ListDoctorController(request, response) {
    try {
        const key = CacheService.listKey("doctors", request.query)
        const { value, status } = await CacheService.remember(key, () => DoctorService.list(request.query))
        response.set("X-Cache", status)
        return response.json(value)
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
