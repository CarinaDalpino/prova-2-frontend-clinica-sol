export function createJob({ name, handle }) {
    if (!name || typeof name !== 'string') {
        throw new Error('Job precisa receber um name válido.')
    }
    if (typeof handle !== 'function') {
        throw new Error('Job precisa receber um handle(payload) válido.')
    }
    return { name, handle }
}
