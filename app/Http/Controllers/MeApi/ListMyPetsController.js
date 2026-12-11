import PetService from "../../../Services/PetService.js"

export default async function ListMyPetsController(request, response) {
    try {
        const pets = await PetService.list(request.userId, request.query)
        return response.json(pets)
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
