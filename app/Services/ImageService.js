import fs from "node:fs/promises"
import path from "node:path"
import crypto from "node:crypto"

const allowedExtensions = [".jpg", ".jpeg", ".png", ".gif", ".webp"]

const ImageService = {
    allowedExtensions,

    isAllowed(fileName) {
        const extension = path.extname(fileName).toLowerCase()
        return allowedExtensions.includes(extension)
    },

    directory(folder) {
        return path.resolve(process.cwd(), "storage", folder)
    },

    // o nome gravado é gerado aqui; o nome enviado pelo cliente nunca vira caminho
    async save(image, folder) {
        const extension = path.extname(image.name).toLowerCase()
        const fileName = `${Date.now()}_${crypto.randomUUID()}${extension}`
        await fs.mkdir(this.directory(folder), { recursive: true })
        await image.mv(path.join(this.directory(folder), fileName))
        return fileName
    },

    async remove(folder, fileName) {
        if (!fileName) {
            return
        }
        await fs.rm(path.join(this.directory(folder), fileName), { force: true })
    }
}

export default ImageService
