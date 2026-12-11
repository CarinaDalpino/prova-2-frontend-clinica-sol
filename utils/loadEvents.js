import loadUnits from './loadUnits.js'

// devolve um Map: nome do Event -> handle
export default async function loadEvents(directory) {
    const events = await loadUnits(directory)
    return new Map(events.map(({ name, handle }) => [name, handle]))
}
