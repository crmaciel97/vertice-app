import { NavLink, Outlet } from 'react-router-dom'
import Logo, { Simbolo } from './Logo.jsx'
import { useAuth } from '../context/AuthContext.jsx'

// Ordem seguindo o mapa de páginas do documento mestre (seção 7).
const ITENS_MENU = [
  { path: '/hoje', label: 'Hoje' },
  { path: '/estudar', label: 'Estudar' },
  { path: '/dashboard', label: 'Dashboard' },
  { path: '/cronograma', label: 'Plano de Estudos' },
  { path: '/calendario-provas', label: 'Calendário de Provas' },
  { path: '/edital', label: 'Edital' },
  { path: '/revisoes', label: 'Revisões' },
  { path: '/flashcards', label: 'Flashcards' },
  { path: '/bizus', label: 'Bizus e Teoremas' },
  { path: '/vertice-ia', label: 'Vértice IA' },
  { path: '/caderno-erros', label: 'Caderno de Erros' },
  { path: '/simulados', label: 'Simulados' },
  { path: '/redacao', label: 'Redação' },
  { path: '/desempenho', label: 'Desempenho' },
  { path: '/insights', label: 'Insights' },
  { path: '/metas', label: 'Metas' },
  { path: '/recompensas', label: 'Recompensas' },
  { path: '/concursos', label: 'Concursos' },
  { path: '/configuracoes', label: 'Configurações' },
]

function diasRestantesTrial(profile) {
  if (!profile?.trial_expira_em || profile.plano !== 'trial') return null
  const diff = new Date(profile.trial_expira_em) - new Date()
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
}

// Casca da aplicação autenticada: menu lateral fixo + header com contador de trial
// (seção 5). As demais entradas do menu lateral completo (Dashboard, Edital, Calendário
// de Provas, etc.) entram conforme cada módulo é construído nas próximas fases.
export default function LayoutApp() {
  const { profile, logout } = useAuth()
  const diasTrial = diasRestantesTrial(profile)

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-60 flex-shrink-0 border-r border-slate bg-graphite/50 md:flex md:flex-col">
        <div className="p-6">
          <Logo size={26} />
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {ITENS_MENU.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? 'bg-performance-green/10 text-performance-green' : 'text-muted hover:text-offwhite'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <button onClick={logout} className="m-3 rounded-lg px-3 py-2.5 text-left text-sm text-muted hover:text-offwhite">
          Sair
        </button>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate px-6 py-4 md:hidden">
          <Simbolo size={24} />
          <button onClick={logout} className="text-sm text-muted">
            Sair
          </button>
        </header>

        {diasTrial !== null && (
          <div className="border-b border-slate bg-amber/5 px-6 py-2 text-center font-mono text-xs text-amber">
            Trial — {diasTrial} {diasTrial === 1 ? 'dia restante' : 'dias restantes'}
          </div>
        )}

        <main className="flex-1 px-6 py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
