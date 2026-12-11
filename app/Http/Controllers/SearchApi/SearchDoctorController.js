import DoctorSearchService from "../../../Services/DoctorSearchService.js"

// GET /search/doctors?q=texto&page=&limit=
export default async function SearchDoctorController(request, response) {
    try {
        const q = String(request.query.q ?? "").trim()
        if (!q) {
            return response.status(400).json({ error: "q obrigatório!" })
        }
        const result = await DoctorSearchService.search(q, request.query)
        return response.json(result)
    } catch (error) {
        console.error(error)
        const isElasticDown = error.code === "ECONNREFUSED" || error.code === "ENOTFOUND" || error.code === "EAI_AGAIN"
        if (isElasticDown) {
            return response.status(503).json({ error: "Search unavailable" })
        }
        return response.status(500).json({ error: "Internal server error" })
    }
}
