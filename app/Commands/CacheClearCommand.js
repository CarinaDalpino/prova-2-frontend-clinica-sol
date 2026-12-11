import CacheService from '../Services/CacheService.js'
import redis from '../../database/connections/redis.js'
import { createCommand } from '../../utils/command.js'

export default createCommand({
    name: 'cache:clear',
    description: 'Apaga todas as listagens em cache no Redis',
    async handle() {
        redis.start()
        // espera a conexão ficar pronta (até 5 s)
        const deadline = Date.now() + 5000
        while (!redis.getReadyClient() && Date.now() < deadline) {
            await new Promise((resolve) => setTimeout(resolve, 100))
        }
        const removed = await CacheService.clearAll()
        console.log(`${removed} chave(s) de cache removida(s).`)
        await redis.close()
    }
})
