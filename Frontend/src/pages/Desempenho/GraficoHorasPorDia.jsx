import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'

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
            <CartesianGrid strokeDasharray="3 3" stroke="#232C38" />
            <XAxis dataKey="dataLabel" stroke="#8A93A0" fontSize={11} tickLine={false} axisLine={false} />
            <YAxis stroke="#8A93A0" fontSize={11} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{ background: '#151B23', border: '1px solid #232C38', borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: '#F4F6F8' }}
              formatter={(v) => [`${v}h`, 'Horas']}
            />
            <Line type="monotone" dataKey="horas" stroke="#B6F500" strokeWidth={2} dot={{ fill: '#B6F500', r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
