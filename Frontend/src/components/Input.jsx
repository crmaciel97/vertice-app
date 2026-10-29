export default function Input({ label, error, className = '', ...props }) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block font-display text-sm font-medium text-offwhite">{label}</span>}
      <input
        className={`w-full rounded-lg border bg-obsidian px-4 py-2.5 text-offwhite transition-colors placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-performance-green/40 ${
          error ? 'border-danger' : 'border-slate-2 hover:border-slate focus:border-performance-green/50'
        } ${className}`}
        {...props}
      />
      {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
    </label>
  )
}
