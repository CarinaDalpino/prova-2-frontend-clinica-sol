import UserService from "../../../Services/UserService.js"
import ImageService from "../../../Services/ImageService.js"

// GET /me/picture  (devolve o arquivo da imagem do próprio usuário)
export default async function GetMyPictureController(request, response) {
    try {
        const user = await UserService.find(request.userId)
        if (!user?.picture) {
            return response.status(404).json({ error: "Picture not found" })
        }
        return response.sendFile(user.picture, { root: ImageService.directory("users") })
    } catch (error) {
        console.error(error)
        return response.status(500).json({ error: "Internal server error" })
    }
}
