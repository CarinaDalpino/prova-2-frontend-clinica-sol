import { Command } from 'commander'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import app from './bootstrap/app.js'
import rabbit from './database/connections/rabbit.js'
import loadJobs from './utils/loadJobs.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const program = new Command()
program
    .name('worker')
    .description('Worker RabbitMQ: consome UMA fila e executa os Jobs dela')
    .requiredOption('--queue <queue>', 'nome da fila (ex.: sync-elastic)')
    .parse(process.argv)

const { queue } = program.opts()

app()

// o entrypoint não conhece nenhum Job: o loader varre app/Jobs
const jobs = await loadJobs(path.join(__dirname, 'app', 'Jobs'))
if (jobs.size === 0) {
    console.warn('Atenção: nenhum Job encontrado em app/Jobs')
}

const shutdown = async () => {
    console.log('Encerrando worker...')
    await rabbit.close()
    process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

await rabbit.connect()
console.log(`Worker iniciado. Fila: ${queue}. Jobs conhecidos: ${[...jobs.keys()].join(', ')}`)

await rabbit.consume(queue, async ({ job, payload }) => {
    const handle = jobs.get(job)
    if (!handle) {
        // Job desconhecido nunca vai dar certo: descarta sem tentar de novo
        console.error(`Job não encontrado: ${job}`)
        return
    }
    const startedAt = Date.now()
    console.log(`Job ${job} iniciado`, JSON.stringify(payload))
    await handle(payload)
    console.log(`Job ${job} concluído em ${Date.now() - startedAt}ms`)
})
