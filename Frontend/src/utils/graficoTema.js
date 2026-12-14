// Cores e estilos padrão dos gráficos Recharts. Mesmos valores dos tokens de index.css
// (o SVG do Recharts não lê variáveis do Tailwind).
export const COR = {
  acao: '#B6F500',
  dado: '#44D7FF',
  alerta: '#FFB84D',
  erro: '#FF5D62',
  texto: '#F4F6F8',
  texto2: '#8A93A0',
  linha: '#232C38',
  linhaForte: '#2C3644',
  superficie: '#151B23',
}

// Ordem das séries: dado primeiro; verde só quando a série é a meta ou o progresso.
export const SERIES = [COR.dado, COR.alerta, '#9AA7FF', '#F49AC2', COR.texto2]

export const eixo = {
  stroke: COR.linha,
  tick: { fill: COR.texto2, fontSize: 11, fontFamily: 'Inter, sans-serif' },
  tickLine: false,
  axisLine: { stroke: COR.linha },
}

export const grade = { stroke: COR.linha, strokeDasharray: '3 3', vertical: false }

export const dica = {
  contentStyle: {
    background: COR.superficie,
    border: `1px solid ${COR.linha}`,
    borderRadius: 8,
    color: COR.texto,
    fontSize: 12,
  },
  labelStyle: { color: COR.texto2 },
  cursor: { fill: 'rgba(244,246,248,0.04)' },
}
