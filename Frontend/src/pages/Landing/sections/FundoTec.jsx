// Fundo tecnológico reutilizável: malha de pontos sutil + dois orbs de luz da marca.
// Puramente decorativo (aria-hidden), fica atrás do conteúdo sem capturar cliques.
export default function FundoTec({ className = '' }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}>
      {/* malha de pontos */}
      <div
        className="absolute inset-0 opacity-[0.15]"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(244,246,248,0.4) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
          maskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, black, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, black, transparent 75%)',
        }}
      />
      {/* orbs de luz */}
      <div className="absolute -left-20 -top-24 h-72 w-72 rounded-full bg-performance-green/20 blur-[100px]" />
      <div className="absolute -right-20 top-10 h-72 w-72 rounded-full bg-electric-cyan/20 blur-[100px]" />
    </div>
  )
}
