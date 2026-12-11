import DoctorService from "../../../Services/DoctorService.js"
import ImageService from "../../../Services/ImageService.js"

// GET /doctors/:id/image  (devolve o arquivo da foto)
export default async function GetDoctorImageController(request, response) {
    try {
        const doctor = await DoctorService.find(request.params.id)
        if (!doctor?.picture) {
            return response.status(404).json({ error: "Picture not found" })
        }
        return response.sendFile(doctor.picture, { root: ImageService.directory("doctors") })
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
