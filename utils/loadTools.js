import loadUnits from './loadUnits.js'

// devolve a lista de Tools ({ name, description, schema, handle })
export default async function loadTools(directory) {
    return loadUnits(directory)
}
