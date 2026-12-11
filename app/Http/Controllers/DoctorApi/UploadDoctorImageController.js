import DoctorService from "../../../Services/DoctorService.js"
import ImageService from "../../../Services/ImageService.js"

// POST /doctors/:id/image  (multipart/form-data, campo "image")
export default async function UploadDoctorImageController(request, response) {
    try {
        const doctor = await DoctorService.find(request.params.id)
        if (!doctor) {
            return response.status(404).json({ error: "Doctor not found" })
        }
        const fileName = await ImageService.save(request.files.image, "doctors")
        await ImageService.remove("doctors", doctor.picture)
        const updated = await DoctorService.setPicture(doctor.id, fileName)
        return response.status(200).json(updated)
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
