import UserService from "../../../Services/UserService.js"

// POST /me/doctors  { "doctor_ids": [1, 2] }  (associa; repetir não duplica)
export default async function AddMyDoctorsController(request, response) {
    try {
        const raw = request.body.doctor_ids ?? request.body["doctor_ids[]"]
        const list = Array.isArray(raw) ? raw : [raw]
        const doctorIds = list.map(Number).filter((id) => Number.isInteger(id) && id > 0)
        if (raw === undefined || doctorIds.length === 0) {
            return response.status(400).json({ error: "doctor_ids obrigatório (array de ids)" })
        }
        const result = await UserService.addDoctors(request.userId, doctorIds)
        return response.status(201).json(result)
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
