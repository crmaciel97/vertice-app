import { useEffect } from 'react'
import Portal from './Portal.jsx'

// Modal de confirmação com a identidade da marca, substituindo o window.confirm nativo
// (caixa cinza do navegador que quebra o visual). Fecha no Esc e no clique fora.
// Renderizado via Portal pra ficar sempre centralizado (ver Portal.jsx).
//
// Uso: controle `aberto` no pai; `aoConfirmar` executa a ação; `perigo` pinta o botão
// de confirmação em vermelho para ações destrutivas.
export default function ConfirmarAcao({
  aberto,
  titulo,
  mensagem,
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  perigo = false,
  aoConfirmar,
  aoCancelar,
}) {
  useEffect(() => {
    if (!aberto) return
    const onKey = (e) => e.key === 'Escape' && aoCancelar?.()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [aberto, aoCancelar])

  if (!aberto) return null

  return (
    <Portal>
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-fade-in bg-obsidian/80 backdrop-blur-sm" onClick={aoCancelar} />
      <div role="dialog" aria-modal="true" className="card relative w-full max-w-sm animate-fade-up border-slate-2 shadow-2xl">
        <h2 className="font-display text-lg font-bold text-offwhite">{titulo}</h2>
        {mensagem && <p className="mt-2 text-sm text-muted">{mensagem}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button onClick={aoCancelar} className="text-sm text-muted transition hover:text-offwhite">
            {textoCancelar}
          </button>
          <button
            onClick={aoConfirmar}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              perigo
                ? 'bg-danger/90 text-white hover:bg-danger'
                : 'bg-performance-green text-obsidian hover:brightness-110'
            }`}
          >
            {textoConfirmar}
          </button>
        </div>
      </div>
    </div>
    </Portal>
  )
}
