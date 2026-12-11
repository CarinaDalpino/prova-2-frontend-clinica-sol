import { configDotenv } from 'dotenv'
import axios from 'axios'

/** Elasticsearch é só HTTP + JSON. O host fica na rede interna (sem ports no compose). */
export default (() => {
    configDotenv({ quiet: true })

    const host = process.env.ELASTIC_HOST || 'elasticsearch_host'
    const port = process.env.ELASTIC_PORT || '9200'

    return axios.create({
        baseURL: `http://${host}:${port}`,
        headers: { 'Content-Type': 'application/json' }
    })
})()
