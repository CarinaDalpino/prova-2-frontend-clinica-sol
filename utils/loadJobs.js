import loadUnits from './loadUnits.js'

// devolve um Map: nome do Job -> handle
export default async function loadJobs(directory) {
    const jobs = await loadUnits(directory)
    return new Map(jobs.map(({ name, handle }) => [name, handle]))
}
