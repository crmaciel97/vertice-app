import { Link } from 'react-router-dom'
import Logo from '../components/Logo.jsx'

// Placeholder consistente para rotas que ainda não foram construídas nesta fase.
export default function EmBreve({ titulo }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo size={40} />
      <div>
        <p className="eyebrow mb-2">EM CONSTRUÇÃO</p>
        <h1 className="font-display text-3xl font-bold">{titulo}</h1>
        <p className="mt-3 max-w-md text-muted">
          Este módulo chega nas próximas fases do build. Acompanhe o progresso no README do projeto.
        </p>
      </div>
      <Link to="/" className="btn-secondary">
        Voltar para a Home
      </Link>
    </div>
  )
}
