import { useEffect, useState } from 'react'
import { modelosEstudoApi } from '../../services/modelosEstudoApi.js'

const ORDEM_MODELOS = ['manual', 'iniciante', 'intermediario', 'avancado']

function faixaLabel(faixaHoras) {
  if (!faixaHoras) return null
  if (faixaHoras.max === null) return `${faixaHoras.min}h ou mais por semana`
  return `até ${faixaHoras.max}h por semana`
}

// Modelos de Estudo (pedido do usuário): o aluno escolhe entre Manual (comportamento
// atual, sem automação) e 3 perfis de ritmo calibrados pela ciência da aprendizagem
// (ver services/modelosEstudo.js no Backend para as fontes). Escolher um modelo
// não-manual libera o botão de gerar a agenda automaticamente — a geração em si é um
// passo separado e explícito, nunca silenciosa.
export default function PainelModeloEstudo({ targetExamId, blocosProtegidos, aoAgendaGerada }) {
  const [modelos, setModelos] = useState(null)
  const [modeloAtual, setModeloAtual] = useState(null)
  const [expandido, setExpandido] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [gerando, setGerando] = useState(false)
  const [resultado, setResultado] = useState(null)
  const [erro, setErro] = useState(null)

  useEffect(() => {
    Promise.all([modelosEstudoApi.listar(), modelosEstudoApi.obterAtual()]).then(([lista, atual]) => {
      setModelos(lista)
      setModeloAtual(atual.modeloEstudo)
    })
  }, [])

  async function escolherModelo(chave) {
    setSalvando(true)
    setErro(null)
    try {
      const atual = await modelosEstudoApi.definir(chave)
      setModeloAtual(atual.modeloEstudo)
      setResultado(null)
    } finally {
      setSalvando(false)
    }
  }

  async function gerarAgenda() {
    setGerando(true)
    setErro(null)
    try {
      const r = await modelosEstudoApi.gerarAgenda(targetExamId)
      setResultado(r)
      aoAgendaGerada()
    } catch (err) {
      setErro(err.message)
    } finally {
      setGerando(false)
    }
  }

  if (!modelos || !modeloAtual) return null

  const config = modelos[modeloAtual]

  return (
    <div className="card border-slate-2">
      <button onClick={() => setExpandido((e) => !e)} className="flex w-full items-center justify-between text-left">
        <div>
          <p className="eyebrow">MODELO DE ESTUDO</p>
          <p className="mt-1 font-display text-lg font-semibold text-offwhite">{config.label}</p>
        </div>
        <span className="text-muted">{expandido ? '−' : '+'}</span>
      </button>

      {expandido && (
        <div className="mt-4 space-y-4 border-t border-slate pt-4">
          <div className="grid gap-2 sm:grid-cols-2">
            {ORDEM_MODELOS.map((chave) => {
              const m = modelos[chave]
              const ativo = chave === modeloAtual
              return (
                <button
                  key={chave}
                  onClick={() => escolherModelo(chave)}
                  disabled={salvando}
                  className={`rounded-lg border px-3 py-3 text-left transition disabled:opacity-60 ${
                    ativo ? 'border-performance-green bg-performance-green/10' : 'border-slate-2'
                  }`}
                >
                  <p className={`font-display text-sm font-semibold ${ativo ? 'text-performance-green' : 'text-offwhite'}`}>
                    {m.label}
                  </p>
                  {faixaLabel(m.faixaHoras) && <p className="mt-0.5 font-mono text-[10px] text-electric-cyan">{faixaLabel(m.faixaHoras)}</p>}
                  <p className="mt-1 text-[11px] text-muted">{m.descricao}</p>
                </button>
              )
            })}
          </div>

          {config.automatico && (
            <div className="rounded-lg border border-slate-2 p-3">
              <p className="font-mono text-[10px] text-muted">METAS DESTE MODELO</p>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-offwhite sm:grid-cols-4">
                <div>
                  <p className="font-mono text-base font-semibold text-performance-green">{config.questoesPorDiaSugerido}</p>
                  <p className="text-muted">questões/dia</p>
                </div>
                <div>
                  <p className="font-mono text-base font-semibold text-performance-green">{config.simuladosPorSemana}</p>
                  <p className="text-muted">simulados/sem.</p>
                </div>
                <div>
                  <p className="font-mono text-base font-semibold text-performance-green">
                    {Math.round(config.proporcaoTeoria * 100)}/{Math.round(config.proporcaoPratica * 100)}
                  </p>
                  <p className="text-muted">teoria/prática</p>
                </div>
                <div>
                  <p className="font-mono text-base font-semibold text-performance-green">{config.intervalosRevisaoDias[0]}d</p>
                  <p className="text-muted">1ª revisão</p>
                </div>
              </div>

              <div className="mt-4 border-t border-slate pt-3">
                <p className="text-xs text-muted">
                  Gerar a agenda distribui blocos de <span className="text-offwhite">Estudo</span> no seu Cronograma,
                  proporcionalmente ao peso de cada matéria no edital, alternando matérias entre os dias. Horários marcados como{' '}
                  <span className="text-offwhite">protegidos</span> nunca são tocados
                  {blocosProtegidos > 0 ? ` (você tem ${blocosProtegidos} protegido(s) agora).` : ' — marque refeição/translado como protegido antes de gerar, se for o caso.'}
                </p>
                <button onClick={gerarAgenda} disabled={gerando} className="btn-primary mt-3 w-full disabled:opacity-60">
                  {gerando ? 'Gerando agenda...' : 'Gerar agenda automática'}
                </button>
              </div>
            </div>
          )}

          {erro && <p className="text-xs text-danger">{erro}</p>}

          {resultado && (
            <div className="rounded-lg border border-performance-green/30 bg-performance-green/5 p-3 text-sm">
              <p className="text-performance-green">
                {resultado.blocosGerados} blocos de estudo gerados ({resultado.horasSemanais}h/semana).
              </p>
              <ul className="mt-2 space-y-0.5 text-xs text-muted">
                {resultado.distribuicaoPorMateria.map((m) => (
                  <li key={m.materiaId}>
                    {m.nome}: {m.horasAlocadas}h
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
