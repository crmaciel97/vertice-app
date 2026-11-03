// Diagramas de geometria PARAMETRIZADOS: em vez de deixar a IA "desenhar" livremente
// (frágil e cheio de erros), ela escolhe uma figura de um catálogo fixo e informa as
// medidas; aqui desenhamos a figura exata em SVG. Suporta os casos mais cobrados em
// concurso. Formato do bloco ```geometria```:
//   { "tipo": "triangulo_retangulo", "cateto1": 3, "cateto2": 4 }
//   { "tipo": "circulo", "raio": 5 }
//   { "tipo": "retangulo", "base": 8, "altura": 3 }
//   { "tipo": "triangulo", "base": 6, "altura": 4, "rotulo": "ABC" }
//   { "tipo": "quadrado", "lado": 5 }

const COR = { traco: '#44D7FF', preenche: 'rgba(68,215,255,0.08)', texto: '#F4F6F8', medida: '#B6F500' }

function Texto({ x, y, children, cor = COR.texto, anchor = 'middle' }) {
  return (
    <text x={x} y={y} fontSize="13" fill={cor} textAnchor={anchor} fontFamily="monospace" dominantBaseline="middle">
      {children}
    </text>
  )
}

function CirculoFig({ raio }) {
  const r = 90
  const cx = 150
  const cy = 120
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill={COR.preenche} stroke={COR.traco} strokeWidth="2" />
      <circle cx={cx} cy={cy} r="2.5" fill={COR.traco} />
      <line x1={cx} y1={cy} x2={cx + r} y2={cy} stroke={COR.medida} strokeWidth="1.5" strokeDasharray="4 3" />
      <Texto x={cx + r / 2} y={cy - 12} cor={COR.medida}>
        r = {raio}
      </Texto>
    </>
  )
}

function RetanguloFig({ base, altura, lado }) {
  const b = lado ?? base
  const h = lado ?? altura
  const esc = 180 / Math.max(b, h)
  const w = b * esc
  const ht = h * esc
  const x = 150 - w / 2
  const y = 120 - ht / 2
  return (
    <>
      <rect x={x} y={y} width={w} height={ht} fill={COR.preenche} stroke={COR.traco} strokeWidth="2" />
      <Texto x={150} y={y + ht + 18} cor={COR.medida}>
        {lado ? `lado = ${lado}` : `base = ${base}`}
      </Texto>
      <Texto x={x - 24} y={120} cor={COR.medida}>
        {lado ? '' : altura}
      </Texto>
    </>
  )
}

function TrianguloRetanguloFig({ cateto1, cateto2 }) {
  const esc = 150 / Math.max(cateto1, cateto2)
  const w = cateto1 * esc
  const h = cateto2 * esc
  const x0 = 80
  const y0 = 200
  // vértices: ângulo reto em (x0,y0), horizontal cateto1, vertical cateto2.
  const A = [x0, y0]
  const B = [x0 + w, y0]
  const C = [x0, y0 - h]
  const hip = Math.sqrt(cateto1 ** 2 + cateto2 ** 2)
  return (
    <>
      <polygon
        points={`${A[0]},${A[1]} ${B[0]},${B[1]} ${C[0]},${C[1]}`}
        fill={COR.preenche}
        stroke={COR.traco}
        strokeWidth="2"
      />
      {/* marca de ângulo reto */}
      <path d={`M ${x0 + 12} ${y0} L ${x0 + 12} ${y0 - 12} L ${x0} ${y0 - 12}`} fill="none" stroke={COR.traco} strokeWidth="1.5" />
      <Texto x={(A[0] + B[0]) / 2} y={y0 + 18} cor={COR.medida}>
        {cateto1}
      </Texto>
      <Texto x={x0 - 18} y={(A[1] + C[1]) / 2} cor={COR.medida}>
        {cateto2}
      </Texto>
      <Texto x={(B[0] + C[0]) / 2 + 14} y={(B[1] + C[1]) / 2 - 8} cor={COR.traco}>
        {Number.isInteger(hip) ? hip : hip.toFixed(2)}
      </Texto>
    </>
  )
}

function TrianguloFig({ base, altura, rotulo }) {
  const esc = 150 / Math.max(base, altura)
  const w = base * esc
  const h = altura * esc
  const y0 = 200
  const xEsq = 150 - w / 2
  const xDir = 150 + w / 2
  const apex = [150, y0 - h]
  const rot = (rotulo || 'ABC').split('')
  return (
    <>
      <polygon
        points={`${xEsq},${y0} ${xDir},${y0} ${apex[0]},${apex[1]}`}
        fill={COR.preenche}
        stroke={COR.traco}
        strokeWidth="2"
      />
      {/* altura */}
      <line x1={150} y1={y0} x2={150} y2={apex[1]} stroke={COR.medida} strokeWidth="1.3" strokeDasharray="4 3" />
      <Texto x={162} y={(y0 + apex[1]) / 2} cor={COR.medida} anchor="start">
        h = {altura}
      </Texto>
      <Texto x={150} y={y0 + 18} cor={COR.medida}>
        base = {base}
      </Texto>
      <Texto x={xEsq - 12} y={y0 + 4} cor={COR.texto}>
        {rot[0]}
      </Texto>
      <Texto x={xDir + 12} y={y0 + 4} cor={COR.texto}>
        {rot[1]}
      </Texto>
      <Texto x={apex[0]} y={apex[1] - 12} cor={COR.texto}>
        {rot[2]}
      </Texto>
    </>
  )
}

export default function DiagramaGeometria({ config }) {
  const { tipo } = config || {}
  let figura = null
  try {
    if (tipo === 'circulo') figura = <CirculoFig raio={Number(config.raio)} />
    else if (tipo === 'retangulo') figura = <RetanguloFig base={Number(config.base)} altura={Number(config.altura)} />
    else if (tipo === 'quadrado') figura = <RetanguloFig lado={Number(config.lado)} />
    else if (tipo === 'triangulo_retangulo')
      figura = <TrianguloRetanguloFig cateto1={Number(config.cateto1)} cateto2={Number(config.cateto2)} />
    else if (tipo === 'triangulo')
      figura = <TrianguloFig base={Number(config.base)} altura={Number(config.altura)} rotulo={config.rotulo} />
  } catch {
    figura = null
  }

  if (!figura) {
    return (
      <div className="my-3 rounded-lg border border-amber/30 bg-amber/5 px-3 py-2 text-xs text-amber">
        Figura de geometria não reconhecida: {String(tipo)}.
      </div>
    )
  }

  return (
    <div className="my-3 overflow-x-auto rounded-xl border border-slate-2 bg-obsidian/60 p-3">
      <svg viewBox="0 0 300 240" className="mx-auto w-full" style={{ maxWidth: 320 }}>
        {figura}
      </svg>
    </div>
  )
}
