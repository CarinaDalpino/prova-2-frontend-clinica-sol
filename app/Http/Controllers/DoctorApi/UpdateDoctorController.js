import DoctorService from "../../../Services/DoctorService.js"

export default async function UpdateDoctorController(request, response) {
    try {
        const { name, crmv, id_specialty } = request.body
        if (!name || !crmv || !id_specialty) {
            return response.status(400).json({ error: "name, crmv and id_specialty are required" })
        }
        const doctor = await DoctorService.update(request.params.id, { name, crmv, id_specialty })
        if (!doctor) {
            return response.status(404).json({ error: "Doctor not found" })
        }
        return response.json(doctor)
    } catch (error) {
        console.error(error)
        if (error.name === "SequelizeUniqueConstraintError") {
            return response.status(409).json({ error: "CRMV already exists" })
        }
        if (error.name === "SequelizeForeignKeyConstraintError") {
            return response.status(400).json({ error: "Specialty not found" })
        }
        return response.status(500).json({ error: "Internal server error" })
    }
}
