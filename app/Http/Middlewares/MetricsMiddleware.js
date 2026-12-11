import { httpDuration } from "../../../utils/metrics.js"

/** Mede cada requisição: método, rota (com :id, não o valor) e status. */
export default function MetricsMiddleware(request, response, next) {
    if (request.path === "/metrics") {
        return next()
    }
    const stopTimer = httpDuration.startTimer()
    response.on("finish", () => {
        // rota casada: "/doctors/:id". Barrada por um middleware (ex.: 401 do AuthMiddleware): só o prefixo ("/me").
        const matched = request.route ? `${request.baseUrl}${request.route.path}` : request.baseUrl
        const route = (matched || "unmatched").replace(/(.)\/$/, "$1")
        stopTimer({ method: request.method, route, status: String(response.statusCode) })
    })
    return next()
}
