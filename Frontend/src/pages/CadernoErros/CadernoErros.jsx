import { useEffect, useState } from 'react'
import { errorNotebookApi } from '../../services/errorNotebookApi.js'
import { Simbolo } from '../../components/Logo.jsx'
import EstadoVazio from '../../components/EstadoVazio.jsx'
import CardErro from './CardErro.jsx'

const MOTIVO_LABEL = {
  nao_sabia: 'Não sabia',
  esqueci: 'Esqueci',
  confundi_conceitos: 'Confundi conceitos',
  interpretacao: 'Interpretação',
  calculo: 'Cálculo',
  desatencao: 'Desatenção',
  chute: 'Chute',
  estrategia: 'Estratégia',
}

// Caderno de Erros Inteligente (seção 8.10): insights do tipo "42% dos seus erros em
// Português são de interpretação" — calculado no Backend a partir dos registros reais.
export default function CadernoErros() {
  const [registros, setRegistros] = useState([])
  const [insights, setInsights] = useState(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    Promise.all([errorNotebookApi.listar(), errorNotebookApi.insights()]).then(([r, i]) => {
      setRegistros(r)
      setInsights(i)
      setCarregando(false)
    })
  }, [])

  async function remover(id) {
    await errorNotebookApi.remover(id)
    setRegistros((prev) => prev.filter((r) => r.id !== id))
  }

  function aoAtualizar(atualizado) {
    setRegistros((prev) => prev.map((r) => (r.id === atualizado.id ? atualizado : r)))
  }

  if (carregando) {
    return (
      <div className="flex h-full items-center justify-center">
        <Simbolo size={32} className="animate-pulse" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <p className="eyebrow">CADERNO DE ERROS</p>
      <h1 className="mt-2 font-display text-3xl font-bold">Seus erros, organizados</h1>

      {insights && !insights.semDados && (
        <div className="mt-6 space-y-3">
          {insights.porDisciplina.map((d) => (
            <div key={d.disciplina} className="card border-electric-cyan/20 bg-electric-cyan/5">
              <p className="text-sm">
                <span className="font-display font-semibold text-electric-cyan">{d.percentualMotivoPrincipal}%</span> dos seus
                erros em <span className="font-medium">{d.disciplina}</span> são de{' '}
                <span className="font-medium">{MOTIVO_LABEL[d.motivoPrincipal] ?? d.motivoPrincipal}</span>.
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 space-y-2">
        {registros.map((r) => (
          <CardErro key={r.id} registro={r} aoRemover={remover} aoAtualizar={aoAtualizar} />
        ))}
      </div>

      {registros.length === 0 && (
        <div className="mt-6">
          <EstadoVazio
            titulo="Nenhum erro registrado ainda"
            descricao='Use o botão "Adicionar ao Caderno de Erros" no Vértice IA ou nos Simulados para começar a identificar seus padrões.'
          />
        </div>
      )}
    </div>
  )
}
