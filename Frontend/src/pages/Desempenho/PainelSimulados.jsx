import { LineChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'

// Histórico + média + nota por matéria dos simulados do concurso selecionado (pedido do
// usuário: Desempenho não pode ser só "horas estudadas", tem que detalhar simulados
// também). notaPorMateria só existe pra simulados gerados por IA (question_attempts).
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
            <CartesianGrid strokeDasharray="3 3" stroke="#232C38" />
            <XAxis
              dataKey="data"
              stroke="#8A93A0"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => new Date(`${v}T00:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
            />
            <YAxis stroke="#8A93A0" fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} />
            <Tooltip
              contentStyle={{ background: '#151B23', border: '1px solid #232C38', borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: '#F4F6F8' }}
              labelFormatter={(v) => new Date(`${v}T00:00:00`).toLocaleDateString('pt-BR')}
              formatter={(v, _n, item) => [`${v}% (${item.payload.totalAcertos}/${item.payload.totalQuestoes})`, item.payload.nome]}
            />
            <Line type="monotone" dataKey="nota" stroke="#00E676" strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {simulados.notaPorMateria.length > 0 && (
        <div className="mt-4 border-t border-slate pt-4">
          <p className="mb-2 font-mono text-[10px] text-muted">ACERTO POR MATÉRIA (simulados gerados por IA)</p>
          <div className="space-y-2">
            {simulados.notaPorMateria.map((m) => (
              <div key={m.disciplina} className="flex items-center gap-3 text-sm">
                <span className="w-28 shrink-0 truncate text-offwhite">{m.disciplina}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-2">
                  <div
                    className={`h-full rounded-full ${m.percentualAcerto >= 70 ? 'bg-performance-green' : m.percentualAcerto >= 50 ? 'bg-amber' : 'bg-danger'}`}
                    style={{ width: `${m.percentualAcerto}%` }}
                  />
                </div>
                <span className="w-20 shrink-0 text-right font-mono text-xs text-muted">
                  {m.percentualAcerto}% ({m.totalAcertos}/{m.totalQuestoes})
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
