import { useId } from 'react'

export default function Input({ label, error, ajuda, className = '', id, ...props }) {
  const idGerado = useId()
  const idCampo = id ?? idGerado
  const idMensagem = `${idCampo}-msg`
  return (
    <div>
      {label && (
        <label htmlFor={idCampo} className="mb-1.5 block font-display text-sm font-medium text-offwhite">
          {label}
        </label>
      )}
      <input
        id={idCampo}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || ajuda ? idMensagem : undefined}
        className={`campo ${error ? 'campo-erro' : ''} ${className}`}
        {...props}
      />
      {(error || ajuda) && (
        <span id={idMensagem} className={`mt-1 block text-xs ${error ? 'text-danger' : 'text-muted'}`}>
          {error || ajuda}
        </span>
      )}
    </div>
  )
}
