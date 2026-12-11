import ImageService from "../../Services/ImageService.js"

/**
 * Valida o arquivo enviado no campo "image" (multipart/form-data):
 * presente, único e com extensão permitida.
 */
export default function VerifyImageMiddleware(request, response, next) {
    const image = request.files?.image
    if (!image) {
        return response.status(400).json({ error: "No image file provided" })
    }
    if (Array.isArray(image)) {
        return response.status(400).json({ error: "Only one image file is allowed" })
    }
    if (!ImageService.isAllowed(image.name)) {
        return response.status(400).json({
            error: `Invalid file extension. Allowed: ${ImageService.allowedExtensions.join(", ")}`
        })
    }
    return next()
}
