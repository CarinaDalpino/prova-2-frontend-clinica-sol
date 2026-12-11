import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * Varre uma pasta (inclusive subpastas) e devolve o export default de cada .js.
 * Unidade nova = arquivo novo: nenhum entrypoint precisa ser editado.
 */
export default async function loadUnits(directory) {
    const entries = await fs.readdir(directory, { recursive: true })
    const files = entries.filter((entry) => entry.endsWith('.js')).sort()
    const units = []
    for (const file of files) {
        const fileUrl = pathToFileURL(path.join(directory, file)).href
        const module = await import(fileUrl)
        if (!module.default) {
            continue
        }
        units.push(module.default)
    }
    return units
}
