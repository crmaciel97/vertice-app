import { Wordmark } from '../../components/Logo.jsx'

// Relatório de desempenho imprimível (salvar como PDF via window.print). Mostra um
// resumo executivo com os números-chave, formatado para impressão em fundo branco.
// Os estilos @media print (index.css) escondem o resto do app e deixam só .area-impressao.
function soma(arr, campo) {
  return (arr ?? []).reduce((s, x) => s + (x[campo] ?? 0), 0)
}

export default function RelatorioDesempenho({ dados, concurso, periodoLabel, aoFechar }) {
  if (!dados) return null

  const totalHoras = soma(dados.horasPorDia, 'horas')
  const totalQuestoes = soma(dados.questoesPorHora?.length ? dados.questoesPorHora : [], 'questoes')
  const horasPorDisciplina = [...(dados.horasPorDisciplina ?? [])].sort((a, b) => b.horas - a.horas)
  const sim = dados.simulados

  const hoje = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-obsidian/90 backdrop-blur-sm">
      {/* Barra de ações (não entra na impressão) */}
      <div className="nao-imprimir sticky top-0 flex items-center justify-between border-b border-slate bg-graphite px-6 py-3">
        <p className="font-display font-semibold text-offwhite">Pré-visualização do relatório</p>
        <div className="flex gap-3">
          <button onClick={aoFechar} className="text-sm text-muted hover:text-offwhite">
            Fechar
          </button>
          <button onClick={() => window.print()} className="btn-primary px-4 py-1.5 text-sm">
            Salvar como PDF
          </button>
        </div>
      </div>

      {/* Conteúdo imprimível */}
      <div className="area-impressao mx-auto my-6 max-w-3xl rounded-xl bg-white p-8 text-[#111] shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-200 pb-4">
          <Wordmark className="text-[#111]" />
          <div className="text-right text-xs text-gray-500">
            <p>Relatório de desempenho</p>
            <p>{hoje}</p>
          </div>
        </div>

        <div className="mt-5">
          <h1 className="text-xl font-bold">{concurso?.nome_concurso ?? 'Seu concurso'}</h1>
          <p className="text-sm text-gray-500">
            {[concurso?.cargo, concurso?.orgao, concurso?.banca].filter(Boolean).join(' · ')} · Período: {periodoLabel}
          </p>
        </div>

        {/* Números-chave */}
        <div className="mt-6 grid grid-cols-3 gap-4">
          <div className="rounded-lg border border-gray-200 p-3 text-center">
            <p className="text-2xl font-bold">{totalHoras.toFixed(1)}h</p>
            <p className="text-xs text-gray-500">horas estudadas</p>
          </div>
          <div className="rounded-lg border border-gray-200 p-3 text-center">
            <p className="text-2xl font-bold">{totalQuestoes}</p>
            <p className="text-xs text-gray-500">questões resolvidas</p>
          </div>
          <div className="rounded-lg border border-gray-200 p-3 text-center">
            <p className="text-2xl font-bold">{sim?.semDados ? '—' : `${sim?.media ?? 0}%`}</p>
            <p className="text-xs text-gray-500">média em simulados</p>
          </div>
        </div>

        {/* Horas por disciplina */}
        {horasPorDisciplina.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-gray-700">Tempo por disciplina</h2>
            <table className="mt-2 w-full text-sm">
              <tbody>
                {horasPorDisciplina.map((d) => (
                  <tr key={d.disciplina} className="border-b border-gray-100">
                    <td className="py-1.5">{d.disciplina}</td>
                    <td className="py-1.5 text-right font-mono">{d.horas.toFixed(1)}h</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Simulados */}
        {sim && !sim.semDados && (
          <div className="mt-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-gray-700">Simulados</h2>
            <p className="mt-2 text-sm">
              {sim.total ?? 0} simulado(s) realizados, com média de <strong>{sim.media}%</strong>.
            </p>
          </div>
        )}

        <p className="mt-8 border-t border-gray-200 pt-4 text-center text-xs text-gray-400">
          Gerado pelo Vértice — o sistema operacional do concurseiro.
        </p>
      </div>
    </div>
  )
}
