import UserService from "../../../Services/UserService.js"

export default async function ListMyDoctorsController(request, response) {
    try {
        const doctors = await UserService.listDoctors(request.userId, request.query)
        return response.json(doctors)
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
