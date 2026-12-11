import UserService from "../../../Services/UserService.js"

// DELETE /me/doctors/:id  (desassocia)
export default async function RemoveMyDoctorController(request, response) {
    try {
        const isRemoved = await UserService.removeDoctor(request.userId, Number(request.params.id))
        if (!isRemoved) {
            return response.status(404).json({ error: "Association not found" })
        }
        return response.status(204).send()
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
