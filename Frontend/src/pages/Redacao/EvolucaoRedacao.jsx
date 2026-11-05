import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts'

// Evolução das notas de redação ao longo do tempo — o aluno vê se está melhorando.
// Usa as redações já avaliadas (essay_evaluations.nota_final), em ordem cronológica.
export default function EvolucaoRedacao({ redacoes }) {
  const avaliadas = (redacoes ?? [])
    .filter((r) => r.essay_evaluations?.[0]?.nota_final != null)
    .slice()
    .reverse() // a lista vem da mais recente para a mais antiga; o gráfico quer o inverso

  // Precisa de pelo menos 2 pontos para uma linha de evolução fazer sentido.
  if (avaliadas.length < 2) return null

  const dados = avaliadas.map((r) => ({
    data: new Date(r.criado_em).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
    nota: r.essay_evaluations[0].nota_final,
  }))

  const primeira = dados[0].nota
  const ultima = dados[dados.length - 1].nota
  const variacao = Math.round((ultima - primeira) * 10) / 10

  return (
    <div className="card border-slate-2">
      <div className="flex items-center justify-between">
        <div>
          <p className="eyebrow">EVOLUÇÃO</p>
          <h3 className="mt-1 font-display font-semibold">Suas notas de redação</h3>
        </div>
        {variacao !== 0 && (
          <span className={`font-mono text-sm font-semibold ${variacao > 0 ? 'text-performance-green' : 'text-danger'}`}>
            {variacao > 0 ? '▲' : '▼'} {Math.abs(variacao)} pts
          </span>
        )}
      </div>
      <div className="mt-4 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={dados} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#232C38" />
            <XAxis dataKey="data" stroke="#8A93A0" fontSize={11} tickLine={false} axisLine={false} />
            <YAxis stroke="#8A93A0" fontSize={11} tickLine={false} axisLine={false} domain={[0, 'dataMax']} />
            <Tooltip
              contentStyle={{ background: '#151B23', border: '1px solid #2C3644', borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: '#F4F6F8' }}
            />
            <Line type="monotone" dataKey="nota" stroke="#B6F500" strokeWidth={2} dot={{ r: 3, fill: '#B6F500' }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
