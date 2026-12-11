import elastic from '../../database/connections/elastic.js'
import DoctorModel from '../Models/DoctorModel.js'
import SpecialtyModel from '../Models/SpecialtyModel.js'

/**
 * Cópia dos veterinários no Elasticsearch (índice "doctors").
 * O Postgres é a fonte da verdade. SÓ o SyncElasticJob chama upsert/remove.
 * Nenhum campo sensível entra no índice (só nome, CRMV e especialidade).
 */
const INDEX = 'doctors'

const indexDefinition = {
    settings: {
        analysis: {
            analyzer: {
                // minúsculas e sem acento: "cirurgia" encontra "Cirurgía"
                folded: { tokenizer: 'standard', filter: ['lowercase', 'asciifolding'] }
            }
        }
    },
    mappings: {
        properties: {
            name: { type: 'text', analyzer: 'folded' },
            crmv: { type: 'text', analyzer: 'folded' },
            specialty: { type: 'text', analyzer: 'folded' }
        }
    }
}

const cache = { ensurePromise: null }

/** Cria o índice se ainda não existe (só uma vez por processo). */
function ensureIndex() {
    if (!cache.ensurePromise) {
        cache.ensurePromise = createIndexIfMissing().catch((error) => {
            cache.ensurePromise = null
            throw error
        })
    }
    return cache.ensurePromise
}

async function createIndexIfMissing() {
    const { status } = await elastic.head(`/${INDEX}`, { validateStatus: (code) => code === 200 || code === 404 })
    if (status === 200) {
        return false
    }
    // 400 = outro processo criou ao mesmo tempo: tudo bem
    await elastic.put(`/${INDEX}`, indexDefinition, { validateStatus: (code) => code === 200 || code === 400 })
    return true
}

function toDocument(doctor) {
    return {
        name: doctor.name,
        crmv: doctor.crmv,
        specialty: doctor.specialty?.name ?? ''
    }
}

async function upsert(doctor) {
    await ensureIndex()
    const { data } = await elastic.put(`/${INDEX}/_doc/${doctor.id}?refresh=wait_for`, toDocument(doctor))
    return data.result // "created" ou "updated"
}

async function remove(id) {
    await ensureIndex()
    const { data } = await elastic.delete(`/${INDEX}/_doc/${id}?refresh=wait_for`, {
        validateStatus: (code) => code === 200 || code === 404
    })
    return data.result // "deleted" ou "not_found"
}

/**
 * Sincroniza pelo id: lê o estado ATUAL no Postgres e espelha no Elastic.
 * Existe -> upsert. Não existe mais -> remove. Serve para criar, editar e excluir.
 */
async function sync(id) {
    const doctor = await DoctorModel.findByPk(id, { include: [{ model: SpecialtyModel, as: 'specialty' }] })
    if (!doctor) {
        return remove(id)
    }
    return upsert(doctor)
}

/** Etapa 1 da busca: o Elastic devolve só os ids, por relevância. */
async function searchIds(q, { page, limit }) {
    const { data, status } = await elastic.post(`/${INDEX}/_search`, {
        _source: false,
        from: (page - 1) * limit,
        size: limit,
        track_total_hits: true,
        query: {
            bool: {
                // 1) palavra inteira, tolerando erro de digitação ("dermatolgia")
                // 2) palavra parcial, para quem ainda está digitando ("cardio")
                should: [
                    {
                        multi_match: {
                            query: q,
                            fields: ['name^2', 'crmv', 'specialty'],
                            fuzziness: 'AUTO:6,12' // só em palavras longas (números e siglas ficam exatos)
                        }
                    },
                    {
                        multi_match: {
                            query: q,
                            type: 'bool_prefix',
                            fields: ['name^2', 'crmv', 'specialty']
                        }
                    }
                ],
                minimum_should_match: 1
            }
        }
    }, { validateStatus: (code) => code === 200 || code === 404 })

    // 404 = índice ainda não criado (nenhum Job rodou): nada a devolver
    if (status === 404) {
        return { total: 0, ids: [] }
    }
    return {
        total: data.hits.total.value,
        ids: data.hits.hits.map((hit) => Number(hit._id))
    }
}

export default { INDEX, ensureIndex, toDocument, upsert, remove, sync, searchIds }
