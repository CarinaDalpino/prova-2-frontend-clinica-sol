import { clearAuthCookie } from '../utils/cookie'

type NavLink = { href: string; label: string }

const links: NavLink[] = [
    { href: '/doctors', label: 'Veterinários' },
    { href: '/search', label: 'Busca' },
    { href: '/my-doctors', label: 'Meus veterinários' },
    { href: '/chat', label: 'Chat' },
    { href: '/pets', label: 'Meus pets' },
    { href: '/specialties', label: 'Especialidades' },
    { href: '/profile', label: 'Meu perfil' },
    { href: '/picture', label: 'Minha foto' }
]

export const Header = () => {
    const currentPath = window.location.pathname

    const handleLogout = () => {
        clearAuthCookie()
        window.location.href = '/login'
    }

    return (
        <header className="header">
            <a className="header-brand" href="/doctors">Clínica Veterinária Sol</a>
            <nav className="header-nav">
                {links.map(({ href, label }) => (
                    <a key={href} href={href} className={currentPath === href ? 'is-active' : ''}>
                        {label}
                    </a>
                ))}
            </nav>
            <button type="button" className="button button-secondary" onClick={handleLogout}>
                Sair
            </button>
        </header>
    )
}
