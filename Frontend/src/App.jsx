import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import RotaProtegida from './components/RotaProtegida.jsx'
import RotaAdmin from './components/RotaAdmin.jsx'
import LayoutApp from './components/LayoutApp.jsx'

import Landing from './pages/Landing/Landing.jsx'
import EmBreve from './pages/EmBreve.jsx'
import Login from './pages/Auth/Login.jsx'
import AdminLogin from './pages/Auth/AdminLogin.jsx'
import Signup from './pages/Auth/Signup.jsx'
import ForgotPassword from './pages/Auth/ForgotPassword.jsx'
import RedefinirSenha from './pages/Auth/RedefinirSenha.jsx'
import ConfirmeSeuEmail from './pages/Auth/ConfirmeSeuEmail.jsx'
import TrialExpired from './pages/Auth/TrialExpired.jsx'
import Onboarding from './pages/Onboarding/Onboarding.jsx'
import Hoje from './pages/Hoje/Hoje.jsx'
import Dashboard from './pages/Dashboard/Dashboard.jsx'
import Edital from './pages/Edital/Edital.jsx'
import EditalRevisar from './pages/EditalRevisar/EditalRevisar.jsx'
import Cronograma from './pages/Cronograma/Cronograma.jsx'
import CalendarioProvas from './pages/CalendarioProvas/CalendarioProvas.jsx'
import Simulados from './pages/Simulados/Simulados.jsx'
import SessaoEstudo from './pages/SessaoEstudo/SessaoEstudo.jsx'
import SessaoEstudoNova from './pages/SessaoEstudoNova/SessaoEstudoNova.jsx'
import Desempenho from './pages/Desempenho/Desempenho.jsx'
import Insights from './pages/Insights/Insights.jsx'
import VerticeIa from './pages/VerticeIa/VerticeIa.jsx'
import CadernoErros from './pages/CadernoErros/CadernoErros.jsx'
import Revisoes from './pages/Revisoes/Revisoes.jsx'
import Flashcards from './pages/Flashcards/Flashcards.jsx'
import Bizus from './pages/Bizus/Bizus.jsx'
import Metas from './pages/Metas/Metas.jsx'
import Recompensas from './pages/Recompensas/Recompensas.jsx'
import Concursos from './pages/Concursos/Concursos.jsx'
import Redacao from './pages/Redacao/Redacao.jsx'
import Configuracoes from './pages/Configuracoes/Configuracoes.jsx'
import Admin from './pages/Admin/Admin.jsx'

// Fase 4: Edital Inteligente (upload + extração por IA + revisão humana), Motor
// Vértice ligado a dados reais, Desempenho com gráficos, Insights de cronograma,
// Simulados gerados por IA, Vértice IA (Tutor de Questões) — chave de IA única do
// Backend, controle por créditos de plano (BYOK removido).
export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Públicas */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/pricing" element={<EmBreve titulo="Planos" />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/redefinir-senha" element={<RedefinirSenha />} />
        <Route path="/confirme-seu-email" element={<ConfirmeSeuEmail />} />
        <Route path="/trial-expired" element={<TrialExpired />} />

        {/* Onboarding: exige sessão + e-mail confirmado, mas roda fora do LayoutApp */}
        <Route element={<RotaProtegida />}>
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
            <Route path="/sessao-estudo" element={<SessaoEstudo />} />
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

        <Route path="*" element={<EmBreve titulo="Página não encontrada" />} />
      </Routes>
    </AuthProvider>
  )
}
