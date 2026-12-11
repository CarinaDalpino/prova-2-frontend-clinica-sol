import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

const App = () => <h1>Clínica Veterinária Sol</h1>

const container = document.getElementById('root')
if (container) {
    createRoot(container).render(
        <StrictMode>
            <App />
        </StrictMode>
    )
}
