export function createCommand({ name, description = '', alias, options = [], handle }) {
    if (!name || typeof name !== 'string') {
        throw new Error('Command precisa receber um name válido.')
    }
    if (typeof handle !== 'function') {
        throw new Error(`Command ${name} precisa receber um handle() válido.`)
    }
    return { name, description, alias, options, handle }
}
