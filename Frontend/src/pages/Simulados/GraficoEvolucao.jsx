import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'
import { COR } from '../../utils/graficoTema.js'

// Gráfico de evolução dos simulados — equivalente ao que a planilha calcula a partir
// dos números que o usuário registra (acertos/total). Puramente derivado do dado manual.
export default function GraficoEvolucao({ simulados }) {
  const dados = simulados.map((s) => ({
    nome: s.nome,
    data: new Date(`${s.data_realizado}T00:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
    nota: s.mock_results?.[0]?.nota ?? 0,
  }))

  return (
    <div className="card border-slate-2">
      <p className="eyebrow">EVOLUÇÃO</p>
      <h3 className="mt-1 font-display font-semibold">% de acertos por simulado</h3>
      <div className="mt-4 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={dados} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={COR.linha} />
            <XAxis dataKey="data" stroke={COR.texto2} fontSize={11} tickLine={false} axisLine={false} />
            <YAxis stroke={COR.texto2} fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} />
            <Tooltip
              contentStyle={{ background: COR.superficie, border: `1px solid ${COR.linha}`, borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: COR.texto }}
              formatter={(valor) => [`${valor}%`, 'Acertos']}
            />
            <Line type="monotone" dataKey="nota" stroke={COR.acao} strokeWidth={2} dot={{ fill: COR.acao, r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
