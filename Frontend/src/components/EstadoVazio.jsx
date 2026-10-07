export default function EstadoVazio({ titulo, descricao, acao }) {
  return (
    <div className="card border-dashed border-slate-2 py-12 text-center">
      <p className="font-display font-semibold text-offwhite">{titulo}</p>
      {descricao && <p className="mx-auto mt-2 max-w-sm text-sm text-muted">{descricao}</p>}
      {acao && <div className="mt-5">{acao}</div>}
    </div>
  )
}
