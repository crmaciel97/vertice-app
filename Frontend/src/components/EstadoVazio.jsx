import Icone from './Icone.jsx'

// Estado vazio padrão. `icone` é opcional (um nó React, ex.: <Icone nome="alvo" />);
// quando não é passado, usa um ícone genérico para a tela vazia nunca ficar "seca".
// Mantém a API anterior (titulo, descricao, acao).
export default function EstadoVazio({ titulo, descricao, acao, icone }) {
  const iconeFinal = icone ?? <Icone nome="bussola" className="h-6 w-6" />
  return (
    <div className="card animate-fade-up border-dashed border-slate-2 py-12 text-center">
      <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl border border-slate-2 bg-obsidian/60 text-muted">
        {iconeFinal}
      </div>
      <p className="font-display font-semibold text-offwhite">{titulo}</p>
      {descricao && <p className="mx-auto mt-2 max-w-sm text-sm text-muted">{descricao}</p>}
      {acao && <div className="mt-5">{acao}</div>}
    </div>
  )
}
