import { useState, useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import Logo from './Logo.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import Icone from './Icone.jsx'

// Menu agrupado por intenção, em vez de uma lista corrida de 19 itens. Cada grupo
// tem um rótulo discreto; cada item ganha um ícone para leitura rápida.
const GRUPOS_MENU = [
  {
    titulo: 'Estudo',
    itens: [
      { path: '/hoje', label: 'Hoje', icone: 'sol' },
      { path: '/estudar', label: 'Estudar', icone: 'play' },
      { path: '/cronograma', label: 'Plano de Estudos', icone: 'calendario' },
      { path: '/edital', label: 'Edital', icone: 'documento' },
      { path: '/revisoes', label: 'Revisões', icone: 'repetir' },
      { path: '/flashcards', label: 'Flashcards', icone: 'cartoes' },
      { path: '/bizus', label: 'Bizus e Teoremas', icone: 'lampada' },
      { path: '/vertice-ia', label: 'Vértice IA', icone: 'faisca' },
    ],
  },
  {
    titulo: 'Avaliação',
    itens: [
      { path: '/simulados', label: 'Simulados', icone: 'alvo' },
      { path: '/redacao', label: 'Redação', icone: 'caneta' },
      { path: '/caderno-erros', label: 'Caderno de Erros', icone: 'alerta' },
      { path: '/calendario-provas', label: 'Calendário de Provas', icone: 'bandeira' },
    ],
  },
  {
    titulo: 'Análise',
    itens: [
      { path: '/dashboard', label: 'Dashboard', icone: 'grade' },
      { path: '/desempenho', label: 'Desempenho', icone: 'grafico' },
      { path: '/insights', label: 'Insights', icone: 'bussola' },
    ],
  },
  {
    titulo: 'Gestão',
    itens: [
      { path: '/metas', label: 'Metas', icone: 'troféu' },
      { path: '/recompensas', label: 'Recompensas', icone: 'presente' },
      { path: '/concursos', label: 'Concursos', icone: 'pilha' },
      { path: '/configuracoes', label: 'Configurações', icone: 'engrenagem' },
    ],
  },
]

// Atalhos principais da barra inferior (mobile). Os demais ficam no "Menu" (drawer).
const ITENS_BOTTOM = [
  { path: '/hoje', label: 'Hoje', icone: 'sol' },
  { path: '/estudar', label: 'Estudar', icone: 'play' },
  { path: '/simulados', label: 'Simulados', icone: 'alvo' },
  { path: '/desempenho', label: 'Desempenho', icone: 'grafico' },
]

function diasRestantesTrial(profile) {
  if (!profile?.trial_expira_em || profile.plano !== 'trial') return null
  const diff = new Date(profile.trial_expira_em) - new Date()
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
}

function iniciais(nome, email) {
  const base = (nome || email || '?').trim()
  const partes = base.split(/\s+/).filter(Boolean)
  if (partes.length >= 2) return (partes[0][0] + partes[1][0]).toUpperCase()
  return base.slice(0, 2).toUpperCase()
}

// Conteúdo da navegação, reusado na sidebar (desktop) e no drawer (mobile).
function ConteudoNav({ onNavegar }) {
  return (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-2">
      {GRUPOS_MENU.map((grupo) => (
        <div key={grupo.titulo}>
          <p className="px-3 pb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted/60">
            {grupo.titulo}
          </p>
          <div className="space-y-0.5">
            {grupo.itens.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onNavegar}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-performance-green/10 text-performance-green'
                      : 'text-muted hover:bg-slate/40 hover:text-offwhite'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {/* Barra indicadora de item ativo */}
                    <span
                      className={`absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-performance-green transition-all ${
                        isActive ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                    <Icone nome={item.icone} className="h-[18px] w-[18px] flex-shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  )
}

// Casca da aplicação autenticada. Sidebar fixa no desktop; drawer deslizante no
// mobile (antes o app ficava sem menu nenhum no celular). Header com perfil e trial.
export default function LayoutApp() {
  const { profile, logout } = useAuth()
  const diasTrial = diasRestantesTrial(profile)
  const [drawerAberto, setDrawerAberto] = useState(false)
  const location = useLocation()

  // Fecha o drawer ao trocar de rota e trava o scroll do body quando aberto.
  useEffect(() => setDrawerAberto(false), [location.pathname])
  useEffect(() => {
    document.body.style.overflow = drawerAberto ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [drawerAberto])

  const nome = profile?.nome_completo
  const email = profile?.email

  return (
    // App shell com a altura EXATA da área visível (100dvh) e sem rolagem do <body>:
    // quem rola é o <main> (abaixo), não o documento. No mobile isso evita que o
    // documento fique mais alto que a tela (100vh > área visível), que era o que deixava
    // um vazio preto rolável abaixo do conteúdo — sobretudo na aba do Vértice IA.
    <div className="flex h-[100dvh] overflow-hidden">
      {/* Sidebar desktop */}
      <aside className="hidden w-64 flex-shrink-0 flex-col overflow-y-auto border-r border-slate bg-graphite/60 backdrop-blur-sm md:flex">
        <div className="p-6">
          <Logo size={26} />
        </div>
        <ConteudoNav />
        <PerfilRodape nome={nome} email={email} profile={profile} logout={logout} />
      </aside>

      {/* Drawer mobile + overlay */}
      {drawerAberto && (
        <>
          <div
            className="fixed inset-0 z-40 bg-obsidian/70 backdrop-blur-sm md:hidden"
            onClick={() => setDrawerAberto(false)}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[82%] flex-col border-r border-slate bg-graphite shadow-2xl md:hidden">
            <div className="flex items-center justify-between p-6">
              <Logo size={24} />
              <button
                onClick={() => setDrawerAberto(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-slate/40 hover:text-offwhite"
                aria-label="Fechar menu"
              >
                <Icone nome="fechar" className="h-5 w-5" />
              </button>
            </div>
            <ConteudoNav onNavegar={() => setDrawerAberto(false)} />
            <PerfilRodape nome={nome} email={email} profile={profile} logout={logout} />
          </aside>
        </>
      )}

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Topbar mobile */}
        <header className="flex shrink-0 items-center justify-between border-b border-slate bg-obsidian/80 px-4 py-3 backdrop-blur-md md:hidden">
          <button
            onClick={() => setDrawerAberto(true)}
            className="flex items-center gap-2 rounded-lg border border-slate-2 bg-graphite px-3 py-1.5 text-sm font-medium text-offwhite transition hover:border-performance-green/40"
            aria-label="Abrir menu"
          >
            <Icone nome="menu" className="h-5 w-5" />
            Menu
          </button>
          <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-gradient text-xs font-bold text-obsidian">
            {iniciais(nome, email)}
          </span>
        </header>

        {diasTrial !== null && (
          <div className="border-b border-slate bg-amber/5 px-6 py-2 text-center font-mono text-xs text-amber">
            Trial — {diasTrial} {diasTrial === 1 ? 'dia restante' : 'dias restantes'}
          </div>
        )}

        {/* main é o container que ROLA (não o body). min-h-0 deixa ele encolher dentro
            do flex pra o overflow interno funcionar. pb-24 no mobile reserva espaço pra
            barra inferior fixa; pt-6 dá respiro no topo. */}
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-7xl px-4 pb-24 pt-6 sm:px-6 md:pb-8 md:pt-8">
            {/* key por rota: reinicia a animação de entrada a cada navegação. */}
            <div key={location.pathname} className="animate-fade-up">
              <Outlet />
            </div>
          </div>
        </main>
      </div>

      {/* Barra de navegação inferior (mobile) — sempre visível, padrão de app nativo.
          4 atalhos principais + "Menu" que abre o drawer com todas as abas. */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t border-slate bg-obsidian/95 backdrop-blur-md md:hidden">
        {ITENS_BOTTOM.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-medium transition ${
                isActive ? 'text-performance-green' : 'text-muted'
              }`
            }
          >
            <Icone nome={item.icone} className="h-5 w-5" />
            {item.label}
          </NavLink>
        ))}
        <button
          onClick={() => setDrawerAberto(true)}
          className="flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-medium text-muted transition"
          aria-label="Abrir menu completo"
        >
          <Icone nome="grade" className="h-5 w-5" />
          Menu
        </button>
      </nav>
    </div>
  )
}

// Cartão de perfil fixo no rodapé da navegação, com avatar de iniciais e botão sair.
function PerfilRodape({ nome, email, profile, logout }) {
  return (
    <div className="border-t border-slate p-3">
      <div className="flex items-center gap-3 rounded-xl px-2 py-2">
        <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-brand-gradient text-sm font-bold text-obsidian">
          {iniciais(nome, email)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-offwhite">{nome || 'Estudante'}</p>
          <p className="truncate font-mono text-[11px] uppercase tracking-wide text-muted">
            {profile?.plano || 'trial'}
          </p>
        </div>
      </div>
      <button
        onClick={logout}
        className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted transition hover:bg-slate/40 hover:text-danger"
      >
        <Icone nome="sair" className="h-[18px] w-[18px]" />
        Sair
      </button>
    </div>
  )
}
