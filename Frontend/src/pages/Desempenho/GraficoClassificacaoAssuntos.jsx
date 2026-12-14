import { useEffect, useState } from 'react'
import { syllabusApi } from '../../services/syllabusApi.js'
import { COR } from '../../utils/graficoTema.js'

const COR_CLASSE = { forte: COR.acao, fraco: COR.erro, atencao: COR.alerta }
const LABEL = { forte: 'Forte', fraco: 'Fraco', atencao: 'Atenção' }

// Item 5 do prompt de correção: classificação forte/fraco/atenção por assunto,
// calculada no Backend a partir dos últimos 3 simulados (services/analiseDesempenho.js).
export default function GraficoClassificacaoAssuntos({ targetExamId }) {
  const [materias, setMaterias] = useState([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    if (!targetExamId) return
    syllabusApi.obterEdital(targetExamId).then(({ materias }) => {
      setMaterias(materias)
      setCarregando(false)
    })
  }, [targetExamId])

  if (carregando) return null

  const itensClassificados = materias
    .flatMap((m) => (m.syllabus_items ?? []).map((i) => ({ ...i, materiaNome: m.nome })))
    .filter((i) => i.classificacao_desempenho)

  if (itensClassificados.length === 0) {
    return (
      <div className="card border-slate-2 lg:col-span-2">
        <p className="eyebrow">MATÉRIAS FORTES E FRACAS</p>
        <p className="mt-3 text-sm text-muted">
          Ainda sem dados suficientes — responda pelo menos 2 simulados com questões do mesmo assunto para essa
          classificação aparecer.
        </p>
      </div>
    )
  }

  return (
    <div className="card border-slate-2 lg:col-span-2">
      <p className="eyebrow">MATÉRIAS FORTES E FRACAS (baseado nos últimos simulados)</p>
      <div className="mt-4 space-y-2">
        {itensClassificados.map((item) => (
          <div key={item.id} className="flex items-center justify-between rounded-lg border border-slate-2 px-3 py-2">
            <div>
              <p className="text-sm">{item.assunto}</p>
              <p className="text-xs text-muted">{item.materiaNome}</p>
            </div>
            <span
              className="rounded-full px-2.5 py-1 font-mono text-[11px]"
              style={{ color: COR_CLASSE[item.classificacao_desempenho], backgroundColor: `${COR_CLASSE[item.classificacao_desempenho]}1A` }}
            >
              {LABEL[item.classificacao_desempenho]}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
