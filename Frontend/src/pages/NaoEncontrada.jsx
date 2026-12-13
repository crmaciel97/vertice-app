import { Link } from 'react-router-dom'
import { Simbolo } from '../components/Logo.jsx'
import useTituloPagina from '../hooks/useTituloPagina.js'

// Página 404 com a identidade da marca (antes era um placeholder "Em Breve").
export default function NaoEncontrada() {
  useTituloPagina('Página não encontrada')
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <Simbolo size={56} className="opacity-60" />
      <p className="mt-6 font-mono text-6xl font-bold text-performance-green">404</p>
      <h1 className="mt-3 font-display text-2xl font-bold text-offwhite">Página não encontrada</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">
        O endereço que você tentou abrir não existe ou foi movido. Vamos te levar de volta ao caminho certo.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link to="/hoje" className="btn-primary">
          Ir para o Hoje
        </Link>
        <Link to="/" className="btn-secondary">
          Página inicial
        </Link>
      </div>
    </div>
  )
}
