import { useState } from 'react'
import { Link } from 'react-router-dom'
import { targetExamsApi } from '../../services/targetExamsApi.js'
import ConfirmarAcao from '../../components/ConfirmarAcao.jsx'

export default function CardConcurso({ concurso, aoDesativar }) {
  const [confirmar, setConfirmar] = useState(false)

  async function desativar() {
    await targetExamsApi.desativar(concurso.id)
    aoDesativar(concurso.id)
    setConfirmar(false)
  }

  return (
    <div className="card border-slate-2">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold">{concurso.nome_concurso}</h3>
          <p className="mt-1 text-sm text-muted">{[concurso.cargo, concurso.orgao, concurso.banca].filter(Boolean).join(' · ') || '—'}</p>
        </div>
        {concurso.data_prova && (
          <span className="whitespace-nowrap font-mono text-xs text-electric-cyan">
            {new Date(`${concurso.data_prova}T00:00:00`).toLocaleDateString('pt-BR')}
            {concurso.data_prova_estimada && ' (estimada)'}
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate pt-3">
        <Link to="/edital" className="btn-secondary px-3 py-1.5 text-xs">
          Ver edital
        </Link>
        <Link to="/dashboard" className="btn-secondary px-3 py-1.5 text-xs">
          Ver dashboard
        </Link>
        <button onClick={() => setConfirmar(true)} className="ml-auto text-xs text-muted hover:text-danger">
          remover
        </button>
      </div>

      <ConfirmarAcao
        aberto={confirmar}
        titulo="Remover concurso"
        mensagem={`Remover "${concurso.nome_concurso}" da sua lista de concursos ativos?`}
        textoConfirmar="Remover"
        perigo
        aoConfirmar={desativar}
        aoCancelar={() => setConfirmar(false)}
      />
    </div>
  )
}
