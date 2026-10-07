import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'

export default function GraficoHorasPorDisciplina({ dados }) {
  return (
    <div className="card border-slate-2">
      <p className="eyebrow">HORAS POR DISCIPLINA</p>
      <div className="mt-4" style={{ height: Math.max(224, dados.length * 40) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={dados} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#232C38" horizontal={false} />
            <XAxis type="number" stroke="#8A93A0" fontSize={11} tickLine={false} axisLine={false} />
            <YAxis dataKey="disciplina" type="category" stroke="#8A93A0" fontSize={11} tickLine={false} axisLine={false} width={110} />
            <Tooltip
              contentStyle={{ background: '#151B23', border: '1px solid #232C38', borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: '#F4F6F8' }}
              formatter={(v) => [`${v}h`, 'Horas']}
            />
            <Bar dataKey="horas" fill="#44D7FF" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
