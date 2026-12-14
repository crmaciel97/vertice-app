import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Legend } from 'recharts'
import { COR } from '../../utils/graficoTema.js'

export default function GraficoQuestoesPorHora({ dados }) {
  const formatado = dados.map((d) => ({
    ...d,
    dataLabel: new Date(`${d.data}T00:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
  }))

  return (
    <div className="card border-slate-2 lg:col-span-2">
      <p className="eyebrow">QUESTÕES/HORA E TAXA DE ACERTO</p>
      <div className="mt-4 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={formatado} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={COR.linha} />
            <XAxis dataKey="dataLabel" stroke={COR.texto2} fontSize={11} tickLine={false} axisLine={false} />
            <YAxis yAxisId="esquerda" stroke={COR.dado} fontSize={11} tickLine={false} axisLine={false} />
            <YAxis yAxisId="direita" orientation="right" stroke={COR.acao} fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} />
            <Tooltip
              contentStyle={{ background: COR.superficie, border: `1px solid ${COR.linha}`, borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: COR.texto }}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Line yAxisId="esquerda" type="monotone" dataKey="questoesPorHora" name="Questões/hora" stroke={COR.dado} strokeWidth={2} dot={{ r: 3 }} />
            <Line yAxisId="direita" type="monotone" dataKey="taxaAcerto" name="Taxa de acerto (%)" stroke={COR.acao} strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
