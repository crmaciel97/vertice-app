import { useEffect, useState } from 'react'
import { modelosEstudoApi } from '../../services/modelosEstudoApi.js'
import { useAuth } from '../../context/AuthContext.jsx'
import ModalGerarAgenda from './ModalGerarAgenda.jsx'
import ConfirmarAcao from '../../components/ConfirmarAcao.jsx'

const ORDEM_MODELOS = ['manual', 'iniciante', 'intermediario', 'avancado']

function faixaLabel(faixaHoras) {
  if (!faixaHoras) return null
  if (faixaHoras.max === null) return `${faixaHoras.min}h ou mais por semana`
  return `até ${faixaHoras.max}h por semana`
}

// Modelos de Estudo (pedido do usuário): o aluno escolhe entre Manual (comportamento
// atual, sem automação) e 3 perfis de ritmo calibrados pela ciência da aprendizagem
// (ver services/modelosEstudo.js no Backend para as fontes). Escolher um modelo
// não-manual libera o botão de gerar a agenda automaticamente — mas antes de gerar,
// um modal pede a quantidade de horas e os horários bloqueados (ModalGerarAgenda.jsx),
// nunca gera silenciosamente.
export default function PainelModeloEstudo({ targetExamId, aoAgendaGerada }) {
  const { profile } = useAuth()
  const [modelos, setModelos] = useState(null)
  const [modeloAtual, setModeloAtual] = useState(null)
  const [expandido, setExpandido] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [modalAberto, setModalAberto] = useState(false)
  const [aviso, setAviso] = useState(null)
  const [modeloParaTrocar, setModeloParaTrocar] = useState(null)

  useEffect(() => {
    Promise.all([modelosEstudoApi.listar(), modelosEstudoApi.obterAtual()]).then(([lista, atual]) => {
      setModelos(lista)
      setModeloAtual(atual.modeloEstudo)
    })
  }, [])

  function escolherModelo(chave) {
    if (chave === modeloAtual) return
    // Trocar de modelo apaga o cronograma automático atual. Se já há um modelo
    // automático ativo, confirma antes (ação destrutiva); senão aplica direto.
    if (modelos[modeloAtual]?.automatico) {
      setModeloParaTrocar(chave)
    } else {
      aplicarModelo(chave)
    }
  }

  async function aplicarModelo(chave) {
    setModeloParaTrocar(null)
    setSalvando(true)
    setAviso(null)
    try {
      const resp = await modelosEstudoApi.definir(chave)
      setModeloAtual(resp.modeloEstudo)
      if (resp.cronogramaLimpo && resp.blocosRemovidos > 0) {
        setAviso(`Cronograma anterior apagado (${resp.blocosRemovidos} blocos). ${resp.precisaRegenerar ? 'Gere a nova agenda abaixo.' : ''}`)
        aoAgendaGerada?.() // atualiza a visão do cronograma (agora vazio de blocos auto)
      }
      // Modelo automático recém-escolhido: já abre o modal de geração da nova agenda.
      if (resp.precisaRegenerar) {
        setExpandido(true)
        setModalAberto(true)
      }
    } finally {
      setSalvando(false)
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

          {aviso && (
            <div className="rounded-lg border border-electric-cyan/30 bg-electric-cyan/5 px-3 py-2 text-xs text-electric-cyan">
              {aviso}
            </div>
          )}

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
                  Antes de gerar, você confirma quantas horas/semana vai estudar e marca os horários que nunca podem virar
                  estudo (refeição, translado...).
                </p>
                <button onClick={() => setModalAberto(true)} className="btn-primary mt-3 w-full">
                  Gerar agenda automática
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {modalAberto && (
        <ModalGerarAgenda
          targetExamId={targetExamId}
          config={config}
          perfil={profile}
          aoFechar={() => setModalAberto(false)}
          aoConcluir={aoAgendaGerada}
        />
      )}

      <ConfirmarAcao
        aberto={!!modeloParaTrocar}
        titulo="Trocar modelo de estudo"
        mensagem={
          modeloParaTrocar
            ? `Trocar para "${modelos[modeloParaTrocar].label}" vai apagar os blocos de ESTUDO atuais e montar um novo plano. Seus horários protegidos e as outras atividades (refeição, trabalho, sono, treino) são mantidos.`
            : ''
        }
        textoConfirmar="Trocar e regerar"
        aoConfirmar={() => aplicarModelo(modeloParaTrocar)}
        aoCancelar={() => setModeloParaTrocar(null)}
      />
    </div>
  )
}
