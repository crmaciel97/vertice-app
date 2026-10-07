// Símbolo oficial do Vértice em SVG (duas linhas subindo até um losango de precisão).
// Usar SVG inline em vez do PNG estático permite recolorir/animar sem perder nitidez em qualquer tamanho.

/**
 * @param {'gradient' | 'green' | 'white' | 'dark'} variant
 * @param {number} size - altura/largura em px
 */
export function Simbolo({ variant = 'gradient', size = 32, className = '' }) {
  const strokeColor =
    variant === 'green' ? '#B6F500' : variant === 'white' ? '#F4F6F8' : variant === 'dark' ? '#0B0F14' : 'url(#vertice-grad)'
  const diamondColor =
    variant === 'green' ? '#44D7FF' : variant === 'white' ? '#F4F6F8' : variant === 'dark' ? '#0B0F14' : '#F4F6F8'

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true">
      {variant === 'gradient' && (
        <defs>
          <linearGradient id="vertice-grad" x1="0" y1="0" x2="100" y2="100">
            <stop offset="0%" stopColor="#B6F500" />
            <stop offset="100%" stopColor="#44D7FF" />
          </linearGradient>
        </defs>
      )}
      <path
        d="M14 16 L50 76 L86 16"
        stroke={strokeColor}
        strokeWidth="7"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="43.5" y="69.5" width="13" height="13" rx="2.5" fill={diamondColor} transform="rotate(45 50 76)" />
    </svg>
  )
}

export function Wordmark({ className = '' }) {
  return (
    <span className={`font-display text-2xl font-extrabold tracking-tight ${className}`}>
      VÉR<span className="text-performance-green">T</span>ICE
    </span>
  )
}

export default function Logo({ withWordmark = true, size = 32, className = '' }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <Simbolo size={size} />
      {withWordmark && <Wordmark />}
    </div>
  )
}
