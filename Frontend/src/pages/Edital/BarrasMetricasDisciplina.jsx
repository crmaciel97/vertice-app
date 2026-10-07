// Duas barras SEMPRE separadas (seção 8.4): Cobertura (quanto já foi visto) e Domínio
// (quanto realmente está sendo acertado em questões). Nunca tratar "concluído" como
// "dominado" — por isso dominio pode ser null quando ainda não há tentativas.
export default function BarrasMetricasDisciplina({ nome, cobertura, dominio, compacto = false }) {
  return (
    <div>
      <p className={compacto ? 'text-sm font-medium text-offwhite' : 'font-display font-semibold'}>{nome}</p>
      <div className={`mt-2 grid gap-4 ${compacto ? 'grid-cols-2' : 'sm:grid-cols-2'}`}>
        <div>
          <div className="flex items-center justify-between font-mono text-[11px] text-muted">
            <span>COBERTURA</span>
            <span className="text-performance-green">{cobertura}%</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate">
            <div className="h-full bg-performance-green transition-all" style={{ width: `${cobertura}%` }} />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between font-mono text-[11px] text-muted">
            <span>DOMÍNIO</span>
            <span className="text-electric-cyan">{dominio !== null ? `${dominio}%` : '—'}</span>
          </div>
          {dominio !== null ? (
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate">
              <div className="h-full bg-electric-cyan transition-all" style={{ width: `${dominio}%` }} />
            </div>
          ) : (
            <p className="mt-1 text-[10px] text-muted">Ainda sem dados de questões</p>
          )}
        </div>
      </div>
    </div>
  )
}
