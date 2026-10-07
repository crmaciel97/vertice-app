import { useEffect, useState } from 'react'
import { reviewsApi } from '../../services/reviewsApi.js'
import { Simbolo } from '../../components/Logo.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'

const ABAS = [
  { valor: 'hoje', label: 'Hoje' },
  { valor: 'atrasadas', label: 'Atrasadas' },
  { valor: 'proximas', label: 'Próximas' },
  { valor: 'concluidas', label: 'Concluídas' },
]

const ESCALA = [1, 2, 3, 4, 5]

// Revisões adaptativas (seção 8.8): não usa 1-7-30 fixo — o desempenho informado ao
// concluir define o próximo intervalo (calculado no Backend, ver reviewsController.js).
export default function Revisoes() {
  const [dados, setDados] = useState(null)
  const [aba, setAba] = useState('hoje')
  const [concluindo, setConcluindo] = useState(null)

  async function carregar() {
    const resposta = await reviewsApi.listar()
    setDados(resposta)
  }

  useEffect(() => {
    carregar()
  }, [])

  async function concluir(id, desempenho) {
    await reviewsApi.concluir(id, desempenho)
    setConcluindo(null)
    carregar()
  }

  if (!dados) {
    return (
      <div className="flex h-full items-center justify-center">
        <Simbolo size={32} className="animate-pulse" />
      </div>
    )
  }

  const lista = dados[aba] ?? []

  return (
    <div className="mx-auto max-w-2xl">
      <p className="eyebrow">REVISÕES</p>
      <h1 className="mt-2 font-display text-3xl font-bold">Revisão espaçada adaptativa</h1>

      <div className="mt-4 flex gap-1 rounded-lg border border-slate-2 p-1">
        {ABAS.map((a) => (
          <button
            key={a.valor}
            onClick={() => setAba(a.valor)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm transition ${
              aba === a.valor ? 'bg-performance-green/10 text-performance-green' : 'text-muted hover:text-offwhite'
            }`}
          >
            {a.label} ({dados[a.valor]?.length ?? 0})
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {lista.map((r) => (
          <div key={r.id} className="card border-slate-2">
            <p className="font-display font-medium">{r.syllabus_items?.assunto}</p>
            <p className="text-xs text-muted">
              {r.syllabus_items?.syllabus_subjects?.nome} · {r.tipo} · agendada para{' '}
              {new Date(`${r.agendada_para}T00:00:00`).toLocaleDateString('pt-BR')}
            </p>

            {!r.concluida && (
              <div className="mt-3 border-t border-slate pt-3">
                {concluindo === r.id ? (
                  <div>
                    <p className="mb-2 text-xs text-muted">Como foi essa revisão?</p>
                    <div className="flex gap-2">
                      {ESCALA.map((n) => (
                        <button
                          key={n}
                          onClick={() => concluir(r.id, n)}
                          className="h-8 w-8 rounded-lg border border-slate-2 font-mono text-sm hover:border-performance-green hover:text-performance-green"
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <button onClick={() => setConcluindo(r.id)} className="btn-secondary text-sm">
                    Marcar como revisado
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {lista.length === 0 && (
        <div className="mt-6">
          <EstadoVazio
            titulo={`Nenhuma revisão ${aba === 'hoje' ? 'para hoje' : aba}`}
            descricao="Revisões são agendadas pelo Vértice IA ou automaticamente conforme você estuda os assuntos do edital."
          />
        </div>
      )}
    </div>
  )
}
