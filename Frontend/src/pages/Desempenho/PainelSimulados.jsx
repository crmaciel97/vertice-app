import { LineChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'
import AcertoPorGrupo from '../../components/AcertoPorGrupo.jsx'
import { COR } from '../../utils/graficoTema.js'

// Histórico + média + nota por matéria dos simulados do concurso selecionado (pedido do
// usuário: Desempenho não pode ser só "horas estudadas", tem que detalhar simulados
// também). acerto por matéria e por banca vem das questões respondidas nos simulados do sistema.
export default function PainelSimulados({ simulados }) {
  if (simulados.semDados) {
    return (
      <div className="card border-slate-2 lg:col-span-2">
        <p className="eyebrow">SIMULADOS</p>
        <p className="mt-3 text-sm text-muted">Nenhum simulado registrado ainda para este concurso.</p>
      </div>
    )
  }

  return (
    <div className="card border-slate-2 lg:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow">SIMULADOS</p>
        <p className="font-mono text-xs text-muted">
          {simulados.totalSimulados} simulados · média{' '}
          <span className="text-performance-green">{simulados.mediaGeral}%</span>
        </p>
      </div>

      <div className="mt-4" style={{ height: 200 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={simulados.historico} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={COR.linha} />
            <XAxis
              dataKey="data"
              stroke={COR.texto2}
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => new Date(`${v}T00:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
            />
            <YAxis stroke={COR.texto2} fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} />
            <Tooltip
              contentStyle={{ background: COR.superficie, border: `1px solid ${COR.linha}`, borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: COR.texto }}
              labelFormatter={(v) => new Date(`${v}T00:00:00`).toLocaleDateString('pt-BR')}
              formatter={(v, _n, item) => [`${v}% (${item.payload.totalAcertos}/${item.payload.totalQuestoes})`, item.payload.nome]}
            />
            <Line type="monotone" dataKey="nota" stroke={COR.dado} strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {(simulados.notaPorMateria?.length > 0 || simulados.notaPorBanca?.length > 0) && (
        <div className="mt-5 grid gap-6 border-t border-slate pt-5 md:grid-cols-2">
          <AcertoPorGrupo titulo="Acerto por matéria" itens={simulados.notaPorMateria} campo="disciplina" />
          <AcertoPorGrupo titulo="Acerto por banca" itens={simulados.notaPorBanca} campo="banca" />
        </div>
      )}
    </div>
  )
}
