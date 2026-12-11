import DoctorService from "../../../Services/DoctorService.js"

export default async function DeleteDoctorController(request, response) {
    try {
        const isRemoved = await DoctorService.remove(request.params.id)
        if (!isRemoved) {
            return response.status(404).json({ error: "Doctor not found" })
        }
        return response.status(204).send()
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
