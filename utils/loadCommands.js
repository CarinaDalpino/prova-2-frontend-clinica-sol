import loadUnits from './loadUnits.js'

export default async function loadCommands(commandsPath, program) {
    const commands = await loadUnits(commandsPath)
    for (const commandDefinition of commands) {
        registerCommand(commandDefinition, program)
    }
}

function registerCommand(commandDefinition, program) {
    const command = program
        .command(commandDefinition.name)
        .description(commandDefinition.description ?? '')

    if (commandDefinition.alias) {
        command.alias(commandDefinition.alias)
    }

    for (const option of commandDefinition.options ?? []) {
        command.option(...option)
    }

    command.action(async (...args) => {
        try {
            await commandDefinition.handle(...args)
        } catch (error) {
            console.error(error)
            process.exit(1)
        }
    })
}
