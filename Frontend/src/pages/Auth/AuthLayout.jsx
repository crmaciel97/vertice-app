import { Link } from 'react-router-dom'
import Logo from '../../components/Logo.jsx'

export default function AuthLayout({ eyebrow, titulo, subtitulo, children, rodape }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <Link to="/" className="mb-10">
        <Logo size={30} />
      </Link>

      <div className="w-full max-w-md">
        <div className="card border-slate-2">
          {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
          <h1 className="font-display text-2xl font-bold">{titulo}</h1>
          {subtitulo && <p className="mt-2 text-sm text-muted">{subtitulo}</p>}

          <div className="mt-6">{children}</div>
        </div>

        {rodape && <div className="mt-6 text-center text-sm text-muted">{rodape}</div>}
      </div>
    </div>
  )
}
