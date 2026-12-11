export function createTool({ name, description, schema = {}, handle }) {
    if (!name || typeof name !== 'string') {
        throw new Error('Tool precisa receber um name válido.')
    }
    if (!description || typeof description !== 'string') {
        throw new Error(`Tool ${name} precisa de uma description (ela é o prompt da Tool).`)
    }
    if (typeof handle !== 'function') {
        throw new Error(`Tool ${name} precisa receber um handle(args) válido.`)
    }
    return { name, description, schema, handle }
}
