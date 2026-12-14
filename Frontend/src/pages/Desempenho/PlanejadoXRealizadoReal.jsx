import { useEffect, useState } from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Legend } from 'recharts'
import { bancoDeHorasApi } from '../../services/bancoDeHorasApi.js'
import { COR } from '../../utils/graficoTema.js'

const LABEL_TECNICA = {
  pomodoro: 'Pomodoro',
  livre: 'Livre',
  '52_17': '52/17',
  timeboxing: 'Timeboxing',
  ciclo_90min: 'Ciclo de 90min',
  flowtime: 'Flowtime',
  outra: 'Outra',
  nao_informada: 'Não informada',
}

// Item 12: compara o que foi PLANEJADO no Cronograma com o que foi de fato REALIZADO
// nas sessões de estudo reais (aba Estudar), com insights automáticos sobre a diferença.
export default function PlanejadoXRealizadoReal() {
  const [dados, setDados] = useState(null)

  useEffect(() => {
    bancoDeHorasApi.planejadoXRealizado().then(setDados)
  }, [])

  if (!dados) return null

  return (
    <div className="card border-slate-2 lg:col-span-2">
      <p className="eyebrow">PLANEJADO NO CRONOGRAMA × REALIZADO NAS SESSÕES</p>

      {dados.comparativoPorSemana.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          Sem dados suficientes ainda — marque blocos de “Estudo” no Cronograma e registre sessões reais em “Estudar” para essa
          comparação aparecer.
        </p>
      ) : (
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dados.comparativoPorSemana} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={COR.linha} />
              <XAxis dataKey="semana" stroke={COR.texto2} fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke={COR.texto2} fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: COR.superficie, border: `1px solid ${COR.linha}`, borderRadius: 8, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="planejado" name="Planejado" fill={COR.texto2} radius={[4, 4, 0, 0]} />
              <Bar dataKey="realizado" name="Realizado" fill={COR.acao} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {dados.horasPorTecnica.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate pt-3">
          {dados.horasPorTecnica.map((t) => (
            <span key={t.tecnica} className="rounded-full bg-slate px-3 py-1 font-mono text-[11px] text-offwhite">
              {LABEL_TECNICA[t.tecnica] ?? t.tecnica}: {t.horas}h
            </span>
          ))}
        </div>
      )}

      {dados.insights.length > 0 && (
        <div className="mt-4 space-y-2 border-t border-slate pt-3">
          {dados.insights.map((texto, i) => (
            <p key={i} className="text-sm text-electric-cyan">
              {texto}
            </p>
          ))}
        </div>
      )}
    </div>
  )
}
