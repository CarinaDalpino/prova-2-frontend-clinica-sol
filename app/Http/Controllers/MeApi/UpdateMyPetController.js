import PetService from "../../../Services/PetService.js"

export default async function UpdateMyPetController(request, response) {
    try {
        const { name, species, breed } = request.body
        if (!name || !species) {
            return response.status(400).json({ error: "name and species are required" })
        }
        const pet = await PetService.update(request.userId, request.params.id, { name, species, breed })
        if (!pet) {
            return response.status(404).json({ error: "Pet not found" })
        }
        return response.json(pet)
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
