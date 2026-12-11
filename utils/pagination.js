export function getPagination(query) {
    const pageRequest = Number(query.page) || 1
    const limitRequest = Number(query.limit) || 10
    const page = (pageRequest < 1) ? 1 : pageRequest
    const limit = (limitRequest > 20) ? 20 : ((limitRequest < 1) ? 10 : limitRequest)
    const offset = (page - 1) * limit
    return { page, limit, offset }
}

export function buildPaginated({ page, limit, total, data }) {
    const next = (page * limit < total) ? page + 1 : null
    return { page, limit, total, next, data }
}
