export default function Return404Controller(request, response) {
    return response.status(404).json({ error: "Not found" })
}
