import { useState } from 'react'
import { Link } from 'react-router-dom'
import Logo from '../Logo.jsx'
import Icone from '../Icone.jsx'

// Links da landing. Em outras páginas (/pricing, /termos) apontam para as âncoras da "/".
const LINKS = [
  { href: '/#como-funciona', rotulo: 'Como funciona' },
  { href: '/#recursos', rotulo: 'Recursos' },
  { href: '/#planos', rotulo: 'Planos' },
  { href: '/#perguntas', rotulo: 'Dúvidas' },
]

export default function CabecalhoSite() {
  const [aberto, setAberto] = useState(false)

  return (
    <header className="sticky top-0 z-50 border-b border-slate bg-obsidian">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" aria-label="Vértice, página inicial">
          <Logo size={26} />
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-7 text-sm text-muted md:flex">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="transition-colors hover:text-offwhite">
              {l.rotulo}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link to="/login" className="btn-ghost hidden px-3 text-sm sm:inline-flex">
            Entrar
          </Link>
          <Link to="/signup" className="btn-primary px-4 text-sm">
            Testar grátis
          </Link>
          <button
            type="button"
            onClick={() => setAberto((v) => !v)}
            aria-expanded={aberto}
            aria-controls="menu-site"
            aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
            className="btn-ghost px-2.5 md:hidden"
          >
            <Icone nome={aberto ? 'fechar' : 'menu'} />
          </button>
        </div>
      </div>

      {aberto && (
        <nav id="menu-site" aria-label="Principal" className="border-t border-slate px-4 pb-4 md:hidden">
          <ul className="divide-y divide-slate">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={() => setAberto(false)} className="block py-3 text-offwhite">
                  {l.rotulo}
                </a>
              </li>
            ))}
            <li>
              <Link to="/login" className="block py-3 text-offwhite">
                Entrar
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  )
}
