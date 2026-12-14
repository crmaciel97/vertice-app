import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'
import { COR } from '../../utils/graficoTema.js'

export default function GraficoHorasPorDia({ dados }) {
  const formatado = dados.map((d) => ({
    ...d,
    dataLabel: new Date(`${d.data}T00:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
  }))

  return (
    <div className="card border-slate-2">
      <p className="eyebrow">HORAS LÍQUIDAS POR DIA</p>
      <div className="mt-4 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={formatado} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={COR.linha} />
            <XAxis dataKey="dataLabel" stroke={COR.texto2} fontSize={11} tickLine={false} axisLine={false} />
            <YAxis stroke={COR.texto2} fontSize={11} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ background: COR.superficie, border: `1px solid ${COR.linha}`, borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: COR.texto }}
              formatter={(v) => [`${v}h`, 'Horas']}
            />
            <Line type="monotone" dataKey="horas" stroke={COR.acao} strokeWidth={2} dot={{ fill: COR.acao, r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
