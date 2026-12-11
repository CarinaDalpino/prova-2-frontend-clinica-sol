import rabbit from '../database/connections/rabbit.js'
import { jobsDispatched } from './metrics.js'

export function createJob({ name, handle }) {
    if (!name || typeof name !== 'string') {
        throw new Error('Job precisa receber um name válido.')
    }
    if (typeof handle !== 'function') {
        throw new Error('Job precisa receber um handle(payload) válido.')
    }

    // quem chama só entrega { job, payload } na fila; o worker daquela fila executa
    async function dispatch(queue, payload = {}) {
        if (!queue || typeof queue !== 'string') {
            throw new Error(`dispatch do ${name} precisa do nome da fila.`)
        }
        await rabbit.publish(queue, { job: name, payload })
        jobsDispatched.inc({ job_name: name, queue })
    }

    return { name, handle, dispatch }
}
