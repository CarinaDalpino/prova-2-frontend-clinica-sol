import DoctorService from "../../../Services/DoctorService.js"

export default async function GetDoctorController(request, response) {
    try {
        const doctor = await DoctorService.find(request.params.id)
        if (!doctor) {
            return response.status(404).json({ error: "Doctor not found" })
        }
        return response.json(doctor)
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
