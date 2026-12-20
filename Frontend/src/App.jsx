import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import RotaProtegida from './components/RotaProtegida.jsx'
import RotaAdmin from './components/RotaAdmin.jsx'
import LayoutApp from './components/LayoutApp.jsx'
import TelaCarregando from './components/TelaCarregando.jsx'

// Rotas públicas de entrada ficam no bundle inicial (primeira pintura rápida).
import Landing from './pages/Landing/Landing.jsx'
import EmBreve from './pages/EmBreve.jsx'
import Login from './pages/Auth/Login.jsx'
const Pricing = lazy(() => import('./pages/Pricing/Pricing.jsx'))
const Termos = lazy(() => import('./pages/Legal/Termos.jsx'))
const Privacidade = lazy(() => import('./pages/Legal/Privacidade.jsx'))
const NaoEncontrada = lazy(() => import('./pages/NaoEncontrada.jsx'))

// Tudo o que vive atrás do login é carregado sob demanda (code-splitting). Antes o
// app inteiro vinha num único chunk de ~1,1 MB; com lazy() cada página vira um chunk
// próprio, baixado só quando o usuário entra nela. Primeiro carregamento muito menor.
const AdminLogin = lazy(() => import('./pages/Auth/AdminLogin.jsx'))
const Signup = lazy(() => import('./pages/Auth/Signup.jsx'))
const ForgotPassword = lazy(() => import('./pages/Auth/ForgotPassword.jsx'))
const RedefinirSenha = lazy(() => import('./pages/Auth/RedefinirSenha.jsx'))
const ConfirmeSeuEmail = lazy(() => import('./pages/Auth/ConfirmeSeuEmail.jsx'))
const TrocarSenha = lazy(() => import('./pages/Auth/TrocarSenha.jsx'))
const TrialExpired = lazy(() => import('./pages/Auth/TrialExpired.jsx'))
const Onboarding = lazy(() => import('./pages/Onboarding/Onboarding.jsx'))
const Hoje = lazy(() => import('./pages/Hoje/Hoje.jsx'))
const Dashboard = lazy(() => import('./pages/Dashboard/Dashboard.jsx'))
const Edital = lazy(() => import('./pages/Edital/Edital.jsx'))
const EditalRevisar = lazy(() => import('./pages/EditalRevisar/EditalRevisar.jsx'))
const Cronograma = lazy(() => import('./pages/Cronograma/Cronograma.jsx'))
const CalendarioProvas = lazy(() => import('./pages/CalendarioProvas/CalendarioProvas.jsx'))
const Simulados = lazy(() => import('./pages/Simulados/Simulados.jsx'))
const SessaoEstudoNova = lazy(() => import('./pages/SessaoEstudoNova/SessaoEstudoNova.jsx'))
const Desempenho = lazy(() => import('./pages/Desempenho/Desempenho.jsx'))
const Insights = lazy(() => import('./pages/Insights/Insights.jsx'))
const VerticeIa = lazy(() => import('./pages/VerticeIa/VerticeIa.jsx'))
const CadernoErros = lazy(() => import('./pages/CadernoErros/CadernoErros.jsx'))
const Revisoes = lazy(() => import('./pages/Revisoes/Revisoes.jsx'))
const Flashcards = lazy(() => import('./pages/Flashcards/Flashcards.jsx'))
const Bizus = lazy(() => import('./pages/Bizus/Bizus.jsx'))
const Metas = lazy(() => import('./pages/Metas/Metas.jsx'))
const Recompensas = lazy(() => import('./pages/Recompensas/Recompensas.jsx'))
const Concursos = lazy(() => import('./pages/Concursos/Concursos.jsx'))
const Redacao = lazy(() => import('./pages/Redacao/Redacao.jsx'))
const Configuracoes = lazy(() => import('./pages/Configuracoes/Configuracoes.jsx'))
const Admin = lazy(() => import('./pages/Admin/Admin.jsx'))
const SistemaVisual = import.meta.env.DEV ? lazy(() => import('./pages/SistemaVisual/SistemaVisual.jsx')) : null

export default function App() {
  return (
    <AuthProvider>
      <Suspense fallback={<TelaCarregando />}>
        <Routes>
          {/* Públicas */}
          <Route path="/" element={<Landing />} />
          {SistemaVisual && <Route path="/sistema-visual" element={<SistemaVisual />} />}
          <Route path="/login" element={<Login />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/termos" element={<Termos />} />
          <Route path="/privacidade" element={<Privacidade />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/redefinir-senha" element={<RedefinirSenha />} />
          <Route path="/confirme-seu-email" element={<ConfirmeSeuEmail />} />
          <Route path="/trial-expired" element={<TrialExpired />} />
          <Route path="/supabase/auth/v1/callback" element={<Navigate to="/hoje" replace />} />

          {/* Onboarding e troca de senha obrigatória: exigem sessão mas rodam fora do LayoutApp */}
          <Route element={<RotaProtegida />}>
            <Route path="/trocar-senha" element={<TrocarSenha />} />
            <Route path="/onboarding" element={<Onboarding />} />

            {/* Autenticadas, dentro do menu lateral */}
            <Route element={<LayoutApp />}>
              <Route path="/hoje" element={<Hoje />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/edital" element={<Edital />} />
              <Route path="/edital/revisar" element={<EditalRevisar />} />
              <Route path="/cronograma" element={<Cronograma />} />
              <Route path="/calendario-provas" element={<CalendarioProvas />} />
              <Route path="/simulados" element={<Simulados />} />
              <Route path="/estudar" element={<SessaoEstudoNova />} />
              <Route path="/desempenho" element={<Desempenho />} />
              <Route path="/insights" element={<Insights />} />
              <Route path="/vertice-ia" element={<VerticeIa />} />
              <Route path="/caderno-erros" element={<CadernoErros />} />
              <Route path="/revisoes" element={<Revisoes />} />
              <Route path="/flashcards" element={<Flashcards />} />
              <Route path="/bizus" element={<Bizus />} />
              <Route path="/metas" element={<Metas />} />
              <Route path="/recompensas" element={<Recompensas />} />
              <Route path="/concursos" element={<Concursos />} />
              <Route path="/redacao" element={<Redacao />} />
              <Route path="/configuracoes" element={<Configuracoes />} />
            </Route>
          </Route>

          {/* Admin: rota separada, fora do LayoutApp comum — não aparece no menu lateral,
              só acessível por URL direta e protegida por profile.role === 'admin'. */}
          <Route element={<RotaAdmin />}>
            <Route path="/admin" element={<Admin />} />
          </Route>

          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  )
}
