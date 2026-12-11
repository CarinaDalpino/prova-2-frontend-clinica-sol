/**
 * Tool: a unidade de execução do entrypoint MCP.
 * name: o que a IA chama (snake_case). description: o texto que a IA LÊ para decidir quando usar a Tool,
 * ou seja, é o "prompt" dela. input: o que a IA precisa enviar (formato zod; {} = nada).
 * handle(args): faz o trabalho (chamando um Service) e devolve um objeto.
 */
export function createTool({ name, description, input = {}, handle }) {
    if (!name || typeof name !== 'string') {
        throw new Error('Tool precisa receber um name válido.')
    }
    if (!description || typeof description !== 'string') {
        throw new Error(`Tool ${name} precisa de uma description: é ela que a IA lê para escolher a Tool.`)
    }
    if (typeof handle !== 'function') {
        throw new Error(`Tool ${name} precisa receber um handle(args) válido.`)
    }
    return { name, description, input, handle }
}
