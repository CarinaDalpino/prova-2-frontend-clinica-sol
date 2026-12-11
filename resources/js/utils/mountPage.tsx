import { StrictMode, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { hasAuthCookie } from './cookie'
import '../../css/app.css'

type MountOptions = { isProtected: boolean }

/** Sem token, sem tela: toda view protegida confere o cookie antes de renderizar. */
export const mountPage = (Page: ComponentType, { isProtected }: MountOptions): void => {
    if (isProtected && !hasAuthCookie()) {
        window.location.href = '/login'
        return
    }
    const container = document.getElementById('root')
    if (!container) {
        return
    }
    createRoot(container).render(
        <StrictMode>
            <Page />
        </StrictMode>
    )
}
