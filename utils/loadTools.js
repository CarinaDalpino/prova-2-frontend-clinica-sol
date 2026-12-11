import loadUnits from './loadUnits.js'

/** Lista de Tools de app/Tools. Tool nova = arquivo novo, sem editar o entrypoint. */
export default async function loadTools(directory) {
    const tools = await loadUnits(directory)
    const names = new Set()
    for (const tool of tools) {
        if (names.has(tool.name)) {
            throw new Error(`Tool duplicada: ${tool.name}`)
        }
        names.add(tool.name)
    }
    return tools
}
