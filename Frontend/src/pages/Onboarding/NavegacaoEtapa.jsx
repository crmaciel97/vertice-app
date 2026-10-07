export default function NavegacaoEtapa({ voltar, podeAvancar = true, textoAvancar = 'Continuar', tipo = 'submit' }) {
  return (
    <div className="mt-8 flex items-center justify-between">
      {voltar ? (
        <button type="button" onClick={voltar} className="text-sm text-muted hover:text-offwhite">
          ← Voltar
        </button>
      ) : (
        <span />
      )}
      <button type={tipo} disabled={!podeAvancar} className="btn-primary disabled:opacity-50">
        {textoAvancar}
      </button>
    </div>
  )
}
