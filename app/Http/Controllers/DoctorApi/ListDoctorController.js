import DoctorService from "../../../Services/DoctorService.js"

export default async function ListDoctorController(request, response) {
    try {
        const doctors = await DoctorService.list(request.query)
        return response.json(doctors)
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
