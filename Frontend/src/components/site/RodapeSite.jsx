import { Link } from 'react-router-dom'
import Logo from '../Logo.jsx'
import { EMAIL_SUPORTE, IDENTIFICACAO_VENDEDOR } from '../../data/site.js'

export default function RodapeSite() {
  return (
    <footer className="border-t border-slate px-4 py-12 sm:px-6">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo size={24} />
          <p className="mt-4 max-w-sm text-sm text-muted">
            Organizador de estudos para concursos. O Vértice planeja e acompanha; quem estuda e passa é você.
          </p>
        </div>

        <nav aria-label="Produto">
          <p className="eyebrow text-muted">Produto</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><a href="/#como-funciona" className="text-muted hover:text-offwhite">Como funciona</a></li>
            <li><Link to="/pricing" className="text-muted hover:text-offwhite">Planos</Link></li>
            <li><Link to="/login" className="text-muted hover:text-offwhite">Entrar</Link></li>
            <li><Link to="/signup" className="text-muted hover:text-offwhite">Criar conta</Link></li>
          </ul>
        </nav>

        <nav aria-label="Institucional">
          <p className="eyebrow text-muted">Institucional</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/termos" className="text-muted hover:text-offwhite">Termos de uso</Link></li>
            <li><Link to="/privacidade" className="text-muted hover:text-offwhite">Política de privacidade</Link></li>
            {EMAIL_SUPORTE && (
              <li>
                <a href={`mailto:${EMAIL_SUPORTE}`} className="text-muted hover:text-offwhite">
                  {EMAIL_SUPORTE}
                </a>
              </li>
            )}
          </ul>
        </nav>
      </div>

      <div className="mx-auto mt-10 flex max-w-6xl flex-col gap-1 border-t border-slate pt-6 text-xs text-muted sm:flex-row sm:justify-between">
        <p>© {new Date().getFullYear()} Vértice</p>
        {IDENTIFICACAO_VENDEDOR && <p>{IDENTIFICACAO_VENDEDOR}</p>}
      </div>
    </footer>
  )
}
