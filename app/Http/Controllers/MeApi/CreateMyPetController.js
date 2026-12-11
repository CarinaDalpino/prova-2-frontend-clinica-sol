import PetService from "../../../Services/PetService.js"

export default async function CreateMyPetController(request, response) {
    try {
        const { name, species, breed } = request.body
        if (!name || !species) {
            return response.status(400).json({ error: "name and species are required" })
        }
        const pet = await PetService.create(request.userId, { name, species, breed })
        return response.status(201).json(pet)
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
