import { Link } from 'react-router-dom'
import Logo from '../../../components/Logo.jsx'

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate bg-obsidian/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link to="/">
          <Logo size={28} />
        </Link>
        <nav className="hidden items-center gap-8 font-mono text-xs text-muted md:flex">
          <a href="#modulos" className="hover:text-offwhite">MÓDULOS</a>
          <a href="#planos" className="hover:text-offwhite">PLANOS</a>
        </nav>
        <div className="flex items-center gap-3">
          <Link to="/login" className="hidden font-display text-sm font-semibold text-muted hover:text-offwhite sm:block">
            Entrar
          </Link>
          <Link to="/signup" className="btn-primary px-4 py-2 text-sm">
            Comece grátis
          </Link>
        </div>
      </div>
    </header>
  )
}
