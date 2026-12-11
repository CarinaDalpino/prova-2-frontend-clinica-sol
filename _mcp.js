import { Command } from 'commander'
import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import app from './bootstrap/app.js'
import loadTools from './utils/loadTools.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const program = new Command()
program
    .name('mcp')
    .description('Servidor MCP: expõe as Tools da clínica para uma IA usar')
    .option('--transport <transport>', 'como a IA conecta: "http" (rede) ou "stdio" (processo local)', 'http')
    .option('--port <port>', 'porta do servidor (só no transporte http)', '3003')
    .parse(process.argv)

const { transport, port } = program.opts()

app()

// o entrypoint não conhece nenhuma Tool: o loader varre app/Tools
const tools = await loadTools(path.join(__dirname, 'app', 'Tools'))
if (tools.length === 0) {
    console.warn('Atenção: nenhuma Tool encontrada em app/Tools')
}

// no stdio a saída padrão é o protocolo: log só no stderr
const log = (...args) => console.error(...args)

// registra cada Tool: o entrypoint só repassa name, description e input
const createServer = () => {
    const server = new McpServer({ name: 'clinica-sol', version: '1.0.0' })
    for (const tool of tools) {
        server.registerTool(
            tool.name,
            { description: tool.description, inputSchema: tool.input },
            async (args) => {
                try {
                    const result = await tool.handle(args)
                    return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] }
                } catch (error) {
                    log(`Erro na Tool ${tool.name}:`, error)
                    return { isError: true, content: [{ type: 'text', text: `Erro ao executar ${tool.name}: ${error.message}` }] }
                }
            }
        )
    }
    return server
}

// no stdio a IA roda o processo e fala pela entrada/saída padrão
const startStdio = async () => {
    await createServer().connect(new StdioServerTransport())
    log(`MCP (stdio) pronto com ${tools.length} Tools`)
}

// no http a IA chama POST /mcp pela rede
const startHttp = async () => {
    const web = express()
    web.use(express.json())

    // um endpoint só: a IA faz POST /mcp com cada chamada (JSON-RPC), sem sessão
    web.post('/mcp', async (request, response) => {
        const server = createServer()
        const httpTransport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined })
        response.on('close', () => {
            httpTransport.close()
            server.close()
        })
        await server.connect(httpTransport)
        await httpTransport.handleRequest(request, response, request.body)
    })

    web.all('/mcp', (request, response) => {
        response.status(405).json({ jsonrpc: '2.0', error: { code: -32000, message: 'Método não permitido' }, id: null })
    })

    web.listen(Number(port), () => {
        log(`MCP (http) pronto com ${tools.length} Tools em http://0.0.0.0:${port}/mcp: ${tools.map((tool) => tool.name).join(', ')}`)
    })
}

const start = transport === 'stdio' ? startStdio : startHttp
await start()
