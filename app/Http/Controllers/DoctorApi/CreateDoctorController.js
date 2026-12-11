import DoctorService from "../../../Services/DoctorService.js"

export default async function CreateDoctorController(request, response) {
    try {
        const { name, crmv, id_specialty } = request.body
        const errors = []
        if (!name) {
            errors.push("name obrigatório!")
        }
        if (!crmv) {
            errors.push("crmv obrigatório!")
        }
        if (!id_specialty) {
            errors.push("id_specialty obrigatório!")
        }
        if (errors.length > 0) {
            return response.status(400).json({ error: errors })
        }
        const doctor = await DoctorService.create({ name, crmv, id_specialty })
        return response.status(201).json(doctor)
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
