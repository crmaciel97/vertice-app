// Telas do painel para o site público, montadas com os mesmos blocos e textos das
// telas reais (Hoje, Edital, Questões, Desempenho) e preenchidas com dados de exemplo.
// Cada moldura avisa "Dados de exemplo". Trocar por capturas reais do painel depois da
// Fase 3 do redesign.

function Moldura({ titulo, children, className = '' }) {
  return (
    <figure className={`overflow-hidden rounded-2xl border border-slate-2 bg-obsidian ${className}`}>
      <div className="flex items-center justify-between border-b border-slate px-4 py-2.5">
        <span className="font-mono text-[11px] uppercase tracking-wide text-muted">{titulo}</span>
        <span className="font-mono text-[10px] text-muted">Dados de exemplo</span>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </figure>
  )
}

function Barra({ valor, cor = 'bg-performance-green' }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-slate">
      <div className={`h-full rounded-full ${cor}`} style={{ width: `${valor}%` }} />
    </div>
  )
}

export function TelaHoje({ className = '' }) {
  return (
    <Moldura titulo="Hoje" className={className}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Hoje</p>
          <p className="mt-1 font-display text-xl font-bold">Olá, Marina.</p>
        </div>
        <div className="rounded-xl border border-performance-green/40 px-3 py-1.5 text-right leading-tight">
          <p className="num font-display text-lg font-bold text-performance-green">12</p>
          <p className="font-mono text-[10px] uppercase tracking-wide text-muted">dias seguidos</p>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-performance-green/40 bg-performance-green/5 p-4">
        <p className="eyebrow">Estude agora</p>
        <p className="mt-1.5 font-display text-lg font-bold">Atos administrativos</p>
        <p className="text-sm text-muted">Direito Administrativo · cerca de 50 min</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {['Peso 3 no edital', '9 dias sem revisar este assunto'].map((m) => (
            <span key={m} className="rounded-full bg-obsidian px-2.5 py-1 font-mono text-[11px] text-electric-cyan">
              {m}
            </span>
          ))}
        </div>
        <div className="btn-primary mt-4 w-full text-sm" aria-hidden="true">Começar sessão</div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {[
          { n: 4, r: 'revisões para hoje', c: 'text-amber border-amber/40' },
          { n: 18, r: 'flashcards para hoje', c: 'text-electric-cyan border-electric-cyan/40' },
          { n: 7, r: 'erros a superar', c: 'text-danger border-danger/40' },
        ].map((p) => (
          <div key={p.r} className={`rounded-xl border p-2.5 text-center ${p.c.split(' ')[1]}`}>
            <p className={`num font-display text-xl font-bold ${p.c.split(' ')[0]}`}>{p.n}</p>
            <p className="text-[11px] text-muted">{p.r}</p>
          </div>
        ))}
      </div>

      <div className="mt-3 rounded-xl border border-slate p-3">
        <div className="flex justify-between text-sm">
          <span>Questões hoje</span>
          <span className="num text-muted">22/40</span>
        </div>
        <div className="mt-1.5">
          <Barra valor={55} />
        </div>
      </div>
    </Moldura>
  )
}

export function TelaEdital({ className = '' }) {
  const materias = [
    { nome: 'Língua Portuguesa', feito: 31, total: 38 },
    { nome: 'Direito Constitucional', feito: 22, total: 41 },
    { nome: 'Direito Administrativo', feito: 14, total: 36 },
    { nome: 'Raciocínio Lógico', feito: 6, total: 19 },
  ]
  return (
    <Moldura titulo="Edital" className={className}>
      <div className="flex items-baseline justify-between">
        <p className="font-display font-semibold">TJ · Técnico Judiciário</p>
        <p className="num font-display text-2xl font-bold text-performance-green">54%</p>
      </div>
      <ul className="mt-4 space-y-3.5">
        {materias.map((m) => (
          <li key={m.nome}>
            <div className="flex justify-between text-sm">
              <span>{m.nome}</span>
              <span className="num text-muted">
                {m.feito}/{m.total}
              </span>
            </div>
            <div className="mt-1.5">
              <Barra valor={Math.round((m.feito / m.total) * 100)} />
            </div>
          </li>
        ))}
      </ul>
    </Moldura>
  )
}

export function TelaQuestao({ className = '' }) {
  const questoes = [
    { n: 5, assunto: 'Poderes administrativos', ok: true },
    { n: 6, assunto: 'Licitações · modalidades', ok: true },
    { n: 7, assunto: 'Anulação e revogação', ok: false, resp: 'B', certa: 'C' },
    { n: 8, assunto: 'Agentes públicos', ok: true },
  ]
  return (
    <Moldura titulo="Resultado do simulado" className={className}>
      <div className="flex items-baseline justify-between">
        <div className="flex flex-wrap gap-1.5">
          <span className="badge-neutro">Prova anterior</span>
          <span className="badge-neutro">20 questões</span>
        </div>
        <p className="num font-display text-2xl font-bold">
          15<span className="text-base text-muted">/20</span>
        </p>
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {questoes.map((q) => (
          <li
            key={q.n}
            className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 ${
              q.ok ? 'border-slate' : 'border-danger/50 bg-danger/5'
            }`}
          >
            <span className="flex min-w-0 gap-2.5">
              <span className="num font-mono text-muted">{String(q.n).padStart(2, '0')}</span>
              <span className="truncate">{q.assunto}</span>
            </span>
            {q.ok ? (
              <span className="shrink-0 text-xs text-performance-green">acertou</span>
            ) : (
              <span className="shrink-0 text-xs text-danger">
                marcou {q.resp} · certa {q.certa}
              </span>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">
        Questão 07: <span className="text-offwhite">+ Adicionar ao caderno de erros</span>
      </p>
    </Moldura>
  )
}

export function TelaDesempenho({ className = '' }) {
  const linhas = [
    { nome: 'Português', acerto: 78 },
    { nome: 'Constitucional', acerto: 69 },
    { nome: 'Administrativo', acerto: 54 },
    { nome: 'Raciocínio Lógico', acerto: 41 },
  ]
  return (
    <Moldura titulo="Desempenho" className={className}>
      <p className="eyebrow text-muted">Acerto por matéria · 30 dias</p>
      <ul className="mt-4 space-y-3">
        {linhas.map((l) => (
          <li key={l.nome} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3 text-sm">
            <span className="truncate">{l.nome}</span>
            <Barra valor={l.acerto} cor={l.acerto < 60 ? 'bg-amber' : 'bg-electric-cyan'} />
            <span className="num text-right text-muted">{l.acerto}%</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted">Abaixo de 60% aparece em âmbar: é onde o próximo estudo rende mais ponto.</p>
    </Moldura>
  )
}
