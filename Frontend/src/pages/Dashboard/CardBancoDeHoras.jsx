import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { bancoDeHorasApi } from '../../services/bancoDeHorasApi.js'

// Item 8: horas já estudadas em destaque no Dashboard, com frase motivacional.
export default function CardBancoDeHoras() {
  const [dados, setDados] = useState(null)

  useEffect(() => {
    bancoDeHorasApi.obter().then(setDados)
  }, [])

  if (!dados) return null

  return (
    <div className="card border-performance-green/30 bg-performance-green/5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">BANCO DE HORAS</p>
          <p className="mt-1 font-mono text-4xl font-bold text-performance-green">{dados.totalHoras}h</p>
          <p className="mt-1 text-xs text-muted">
            {dados.horasHoje}h hoje · {dados.horasSemana}h essa semana · {dados.totalSessoes} sessões no total
          </p>
        </div>
        <Link to="/estudar" className="btn-primary px-5 text-sm">
          Estudar agora
        </Link>
      </div>
      <p className="mt-3 border-t border-performance-green/20 pt-3 text-sm italic text-offwhite">"{dados.frase}"</p>
    </div>
  )
}
