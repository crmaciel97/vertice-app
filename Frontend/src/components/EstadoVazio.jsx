// Estado vazio padrão. `icone` é opcional (um nó React, ex.: <Icone nome="alvo" />).
// Mantém a API anterior (titulo, descricao, acao) — só acrescenta ícone e animação.
export default function EstadoVazio({ titulo, descricao, acao, icone }) {
  return (
    <div className="card animate-fade-up border-dashed border-slate-2 py-12 text-center">
      {icone && (
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl border border-slate-2 bg-obsidian/60 text-muted">
          {icone}
        </div>
      )}
      <p className="font-display font-semibold text-offwhite">{titulo}</p>
      {descricao && <p className="mx-auto mt-2 max-w-sm text-sm text-muted">{descricao}</p>}
      {acao && <div className="mt-5">{acao}</div>}
    </div>
  )
}
