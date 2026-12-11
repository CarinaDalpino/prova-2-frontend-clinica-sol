import PetService from "../../../Services/PetService.js"

export default async function DeleteMyPetController(request, response) {
    try {
        const isRemoved = await PetService.remove(request.userId, request.params.id)
        if (!isRemoved) {
            return response.status(404).json({ error: "Pet not found" })
        }
        return response.status(204).send()
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
