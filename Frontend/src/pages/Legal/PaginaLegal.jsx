import CabecalhoSite from '../../components/site/CabecalhoSite.jsx'
import RodapeSite from '../../components/site/RodapeSite.jsx'
import useTituloPagina from '../../hooks/useTituloPagina.js'
import { EMAIL_SUPORTE, IDENTIFICACAO_VENDEDOR } from '../../data/site.js'

// Moldura comum de /termos e /privacidade. `secoes` = [{ titulo, paragrafos: [] }].
export default function PaginaLegal({ titulo, atualizadoEm, secoes }) {
  useTituloPagina(titulo)

  return (
    <div className="min-h-screen">
      <CabecalhoSite />
      <main className="px-4 py-12 sm:px-6 md:py-20">
        <article className="mx-auto max-w-2xl">
          <h1 className="font-display text-3xl font-bold tracking-tight md:text-4xl">{titulo}</h1>
          <p className="mt-3 text-sm text-muted">Última atualização: {atualizadoEm}</p>

          <p className="mt-8 rounded-lg border border-slate p-4 text-sm text-muted">
            Responsável pelo serviço:{' '}
            <span className="text-offwhite">{IDENTIFICACAO_VENDEDOR || 'a ser informado antes do início das vendas'}</span>.
            {EMAIL_SUPORTE && (
              <>
                {' '}Contato: <a href={`mailto:${EMAIL_SUPORTE}`} className="text-offwhite underline">{EMAIL_SUPORTE}</a>.
              </>
            )}
          </p>

          {secoes.map((s, i) => (
            <section key={s.titulo} className="mt-10">
              <h2 className="font-display text-xl font-semibold">
                <span className="num text-muted">{i + 1}.</span> {s.titulo}
              </h2>
              {s.paragrafos.map((p) => (
                <p key={p.slice(0, 40)} className="mt-3 leading-relaxed text-muted">
                  {p}
                </p>
              ))}
            </section>
          ))}
        </article>
      </main>
      <RodapeSite />
    </div>
  )
}
