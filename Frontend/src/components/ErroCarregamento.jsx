import Icone from './Icone.jsx'

// Estado de erro de carregamento padrão, com botão "tentar de novo". Usado quando uma
// chamada de API falha (rede, timeout, backend acordando no Render free) — para a tela
// nunca ficar presa em "carregando" eternamente nem quebrar em branco.
export default function ErroCarregamento({ aoTentarNovamente, mensagem }) {
  return (
    <div className="card animate-fade-up mx-auto max-w-md border-dashed border-slate-2 py-12 text-center">
      <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl border border-danger/30 bg-danger/5 text-danger">
        <Icone nome="alerta" className="h-6 w-6" />
      </div>
      <p className="font-display font-semibold text-offwhite">Não foi possível carregar</p>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
        {mensagem ||
          'Pode ter sido uma instabilidade de conexão. Se o problema persistir, aguarde alguns segundos e tente de novo.'}
      </p>
      {aoTentarNovamente && (
        <button onClick={aoTentarNovamente} className="btn-secondary mt-5">
          Tentar de novo
        </button>
      )}
    </div>
  )
}
