import UserService from "../../../Services/UserService.js"
import ImageService from "../../../Services/ImageService.js"

// POST /me/picture  (multipart/form-data, campo "image")
export default async function UploadMyPictureController(request, response) {
    try {
        const user = await UserService.find(request.userId)
        if (!user) {
            return response.status(404).json({ error: "User not found" })
        }
        const fileName = await ImageService.save(request.files.image, "users")
        await ImageService.remove("users", user.picture)
        const updated = await UserService.setPicture(request.userId, fileName)
        return response.status(200).json(updated)
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
