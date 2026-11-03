import { useMemo } from 'react'

// Avaliador de expressão matemática simples e SEGURO (sem eval). Converte a expressão
// em notação de concurso (^, sqrt, sin...) para um avaliador em x. Aceita só um
// conjunto conhecido de funções/operadores; qualquer coisa fora disso retorna NaN.
const FUNCOES_PERMITIDAS = {
  sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan,
  exp: Math.exp, log: Math.log, abs: Math.abs, pi: Math.PI, e: Math.E,
}

// Avaliador SEGURO por allowlist estrita: remove as palavras-função/constantes
// conhecidas e, se sobrar qualquer letra, $, _, ou separador perigoso, REJEITA a
// expressão antes de compilar. Assim nenhum identificador arbitrário (window, fetch,
// constructor...) passa — só matemática em x. (A expressão vem da nossa própria IA,
// mas tratamos como não confiável.)
function compilarExpr(expr) {
  if (typeof expr !== 'string' || expr.length > 200) return null
  const js = expr.replace(/\^/g, '**')
  // tira tokens permitidos e 'x'; se restar letra/símbolo proibido, rejeita.
  const resto = js.replace(/sqrt|sin|cos|tan|exp|log|abs|pi|e|x/g, '')
  if (/[A-Za-z_$`'"\[\]{};=]/.test(resto)) return null
  // só pode conter dígitos, operadores, parênteses, ponto, vírgula e espaço agora.
  if (!/^[0-9+\-*/().,\s]*$/.test(resto)) return null
  try {
    // Nota: 'with' é incompatível com strict mode, por isso não usamos "use strict"
    // aqui. A segurança vem da allowlist estrita acima (nenhum identificador além de
    // x e das funções matemáticas chega até esta linha).
    // eslint-disable-next-line no-new-func
    const fn = new Function('x', 'F', `with (F) { return (${js}); }`)
    return (x) => {
      try {
        const y = fn(x, FUNCOES_PERMITIDAS)
        return Number.isFinite(y) ? y : NaN
      } catch {
        return NaN
      }
    }
  } catch {
    return null
  }
}

// Desenha o gráfico de uma ou mais funções de x em SVG, com eixos. Puramente client-side,
// sem biblioteca externa. Recebe { funcoes:[{expr,label}], xMin, xMax }.
export default function GraficoFuncao({ config }) {
  const { funcoes = [], xMin = -5, xMax = 5 } = config || {}

  const { paths, yMin, yMax, erro } = useMemo(() => {
    const W = 480, H = 300, N = 240
    const series = []
    let lo = Infinity, hi = -Infinity
    for (const f of funcoes) {
      const compilada = compilarExpr(f.expr)
      if (!compilada) return { erro: `Não consegui interpretar: ${f.expr}` }
      const pts = []
      for (let i = 0; i <= N; i++) {
        const x = xMin + ((xMax - xMin) * i) / N
        const y = compilada(x)
        pts.push({ x, y })
        if (Number.isFinite(y)) {
          lo = Math.min(lo, y)
          hi = Math.max(hi, y)
        }
      }
      series.push({ pts, label: f.label })
    }
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) return { erro: 'Função sem valores reais nesse intervalo.' }
    // margem vertical
    const pad = (hi - lo) * 0.1 || 1
    lo -= pad
    hi += pad
    const sx = (x) => ((x - xMin) / (xMax - xMin)) * W
    const sy = (y) => H - ((y - lo) / (hi - lo)) * H
    const paths = series.map((s) => {
      let d = ''
      let started = false
      for (const p of s.pts) {
        if (!Number.isFinite(p.y)) { started = false; continue }
        d += `${started ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)} `
        started = true
      }
      return { d, label: s.label, x0: sx(xMin), y0: sy(0) }
    })
    return { paths, yMin: lo, yMax: hi, W, H, sx, sy }
  }, [funcoes, xMin, xMax])

  if (erro) {
    return <div className="my-3 rounded-lg border border-amber/30 bg-amber/5 px-3 py-2 text-xs text-amber">{erro}</div>
  }

  const W = 480, H = 300
  const sx = (x) => ((x - xMin) / (xMax - xMin)) * W
  const eixoY = yMin < 0 && yMax > 0 ? H - ((0 - yMin) / (yMax - yMin)) * H : null
  const eixoX0 = xMin < 0 && xMax > 0 ? sx(0) : null
  const CORES = ['#B6F500', '#44D7FF', '#FFB84D']

  return (
    <div className="my-3 overflow-x-auto rounded-xl border border-slate-2 bg-obsidian/60 p-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxWidth: W }}>
        {/* grade */}
        {eixoY !== null && <line x1="0" y1={eixoY} x2={W} y2={eixoY} stroke="#2C3644" strokeWidth="1" />}
        {eixoX0 !== null && <line x1={eixoX0} y1="0" x2={eixoX0} y2={H} stroke="#2C3644" strokeWidth="1" />}
        {paths.map((p, i) => (
          <path key={i} d={p.d} fill="none" stroke={CORES[i % CORES.length]} strokeWidth="2" />
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap gap-3 text-[11px]">
        {funcoes.map((f, i) => (
          <span key={i} className="flex items-center gap-1.5 text-muted">
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: CORES[i % CORES.length] }} />
            {f.label || f.expr}
          </span>
        ))}
        <span className="text-muted">x ∈ [{xMin}, {xMax}]</span>
      </div>
    </div>
  )
}
