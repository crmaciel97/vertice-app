import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { reviewsApi } from '../../services/reviewsApi.js'
import { Simbolo } from '../../components/Logo.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'

const ABAS = [
  { valor: 'hoje', label: 'Hoje' },
  { valor: 'atrasadas', label: 'Atrasadas' },
  { valor: 'proximas', label: 'Próximas' },
  { valor: 'concluidas', label: 'Concluídas' },
]

const ESCALA = [
  { valor: 1, label: 'Esqueci tudo' },
  { valor: 2, label: 'Lembrei pouco' },
  { valor: 3, label: 'Com esforço' },
  { valor: 4, label: 'Bem' },
  { valor: 5, label: 'Muito fácil' },
]

const LABEL_TIPO = { flashcard: 'Flashcard', questao: 'Questão', recordacao_livre: 'Recordação livre', resumo_proprio: 'Resumo próprio' }

// Revisões adaptativas (seção 8.8), agora com SM-2 real (ver Backend/reviewsController.js)
// e conteúdo da última sessão de estudo anexado — antes a tela só mostrava o rótulo do
// assunto sem nenhum material pra de fato revisar.
function diasAtraso(data) {
  return Math.round((new Date(new Date().toDateString()) - new Date(`${data}T00:00:00`)) / 86400000)
}

export default function Revisoes() {
  const [dados, setDados] = useState(null)
  const [aba, setAba] = useState('hoje')
  const [concluindo, setConcluindo] = useState(null)
  const [aviso, setAviso] = useState(null)

  async function carregar() {
    const resposta = await reviewsApi.listar()
    setDados(resposta)
  }

  useEffect(() => {
    carregar()
  }, [])

  async function concluir(id, desempenho) {
    const resultado = await reviewsApi.concluir(id, desempenho)
    setConcluindo(null)
    setAviso({ id, intervaloDias: resultado.intervaloDias })
    carregar()
    setTimeout(() => setAviso(null), 4000)
  }

  if (!dados) {
    return (
      <div className="flex h-full items-center justify-center">
        <Simbolo size={32} className="animate-pulse" />
      </div>
    )
  }

  const lista = dados[aba] ?? []
  const qtdAtrasadas = dados.atrasadas?.length ?? 0
  const qtdHoje = dados.hoje?.length ?? 0

  return (
    <div className="mx-auto max-w-2xl">
      <p className="eyebrow">REVISÕES</p>
      <h1 className="mt-2 font-display text-3xl font-bold">Revisão espaçada adaptativa</h1>
      <p className="mt-2 text-sm text-muted">
        Cada revisão concluída recalcula o próximo intervalo com SM-2 — quanto melhor você lembra, mais o intervalo cresce.
      </p>

      {/* Aviso de revisões não feitas: a revisão atrasada é o que mais custa na memória
          de longo prazo, então ela não pode ficar escondida numa aba — avisa aqui. */}
      {qtdAtrasadas > 0 && aba !== 'atrasadas' && (
        <button
          onClick={() => setAba('atrasadas')}
          className="mt-4 flex w-full items-center justify-between rounded-xl border border-danger/40 bg-danger/5 p-3 text-left transition hover:bg-danger/10"
        >
          <span className="text-sm text-offwhite">
            <span className="font-semibold text-danger">
              {qtdAtrasadas} {qtdAtrasadas === 1 ? 'revisão atrasada' : 'revisões atrasadas'}
            </span>{' '}
            — você deixou de revisar. Faça agora para não esquecer.
          </span>
          <span className="shrink-0 font-mono text-xs text-danger">revisar →</span>
        </button>
      )}
      {qtdAtrasadas === 0 && qtdHoje > 0 && aba !== 'hoje' && (
        <p className="mt-4 text-sm text-amber">
          Você tem {qtdHoje} {qtdHoje === 1 ? 'revisão' : 'revisões'} para hoje.
        </p>
      )}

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
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-display font-medium">
                  {r.syllabus_items?.assunto}
                  {r.syllabus_items?.subassunto && ` — ${r.syllabus_items.subassunto}`}
                </p>
                <p className="text-xs text-muted">
                  {r.syllabus_items?.syllabus_subjects?.nome} · {LABEL_TIPO[r.tipo] ?? r.tipo} · agendada para{' '}
                  {new Date(`${r.agendada_para}T00:00:00`).toLocaleDateString('pt-BR')}
                </p>
                {!r.concluida && aba === 'atrasadas' && diasAtraso(r.agendada_para) > 0 && (
                  <span className="mt-1 inline-block rounded-full border border-danger/40 bg-danger/10 px-2 py-0.5 font-mono text-[10px] text-danger">
                    {diasAtraso(r.agendada_para)} {diasAtraso(r.agendada_para) === 1 ? 'dia' : 'dias'} atrasada
                  </span>
                )}
              </div>
            </div>

            {r.ultima_sessao && (r.ultima_sessao.anotacao || r.ultima_sessao.ponto_de_parada) && (
              <div className="mt-3 rounded-lg bg-slate/40 px-3 py-2">
                <p className="font-mono text-[10px] text-muted">O QUE VOCÊ ANOTOU DA ÚLTIMA VEZ</p>
                {r.ultima_sessao.anotacao && <p className="mt-1 whitespace-pre-wrap text-sm text-offwhite">{r.ultima_sessao.anotacao}</p>}
                {r.ultima_sessao.ponto_de_parada && (
                  <p className="mt-1 text-xs text-muted">Parou em: {r.ultima_sessao.ponto_de_parada}</p>
                )}
              </div>
            )}

            {!r.concluida && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate pt-3">
                <Link
                  to={`/estudar?itemId=${r.syllabus_item_id}&assunto=${encodeURIComponent(r.syllabus_items?.assunto ?? '')}&materia=${encodeURIComponent(r.syllabus_items?.syllabus_subjects?.nome ?? '')}`}
                  className="text-xs text-electric-cyan hover:underline"
                >
                  Estudar esse assunto agora
                </Link>

                {concluindo === r.id ? (
                  <div className="w-full">
                    <p className="mb-2 mt-2 text-xs text-muted">Quão bem você lembrou?</p>
                    <div className="grid grid-cols-5 gap-1.5">
                      {ESCALA.map((e) => (
                        <button
                          key={e.valor}
                          onClick={() => concluir(r.id, e.valor)}
                          className="rounded-lg border border-slate-2 px-1 py-2 text-center text-[10px] leading-tight hover:border-performance-green hover:text-performance-green"
                        >
                          {e.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <button onClick={() => setConcluindo(r.id)} className="btn-secondary ml-auto text-sm">
                    Marcar como revisado
                  </button>
                )}
              </div>
            )}

            {aviso?.id === r.id && (
              <p className="mt-2 text-xs text-performance-green">
                Próxima revisão em {aviso.intervaloDias} dia(s).
              </p>
            )}
          </div>
        ))}
      </div>

      {lista.length === 0 && (
        <div className="mt-6">
          <EstadoVazio
            titulo={`Nenhuma revisão ${aba === 'hoje' ? 'para hoje' : aba}`}
            descricao="As revisões aparecem sozinhas: quando você estuda um assunto e quando erra uma questão no modo treino."
          />
        </div>
      )}
    </div>
  )
}
