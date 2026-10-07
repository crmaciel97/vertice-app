import NavegacaoEtapa from '../NavegacaoEtapa.jsx'

const DIAS_LABEL = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

export default function EtapaResumo({ respostas, voltar, finalizar, enviando, erro }) {
  function aoEnviar(e) {
    e.preventDefault()
    finalizar()
  }

  return (
    <form onSubmit={aoEnviar}>
      <p className="eyebrow">7 DE 8 · CONFIRMAÇÃO</p>
      <h1 className="mt-2 font-display text-2xl font-bold">Pronto para gerar seu plano inicial?</h1>

      <div className="mt-6 space-y-3 text-sm">
        <Linha label="Concurso" valor={respostas.concurso.nome} />
        <Linha label="Cargo / Órgão" valor={[respostas.concurso.cargo, respostas.concurso.orgao].filter(Boolean).join(' · ') || '—'} />
        <Linha label="Horas semanais" valor={`${respostas.horasSemanais}h`} />
        <Linha
          label="Situação de trabalho"
          valor={
            { integral: 'Período integral', parcial: 'Meio período', escala: 'Escala', nao_trabalha: 'Não trabalha' }[
              respostas.situacaoTrabalho
            ] ?? '—'
          }
        />
        <Linha
          label="Dias de descanso"
          valor={respostas.diasDescanso.length ? respostas.diasDescanso.map((d) => DIAS_LABEL[d]).join(', ') : 'Nenhum definido'}
        />
        <Linha label="Matérias fortes" valor={respostas.materiasFortes.join(', ') || '—'} />
        <Linha label="Matérias fracas" valor={respostas.materiasFracas.join(', ') || '—'} />
      </div>

      {erro && <p className="mt-4 text-sm text-danger">{erro}</p>}

      <NavegacaoEtapa voltar={voltar} podeAvancar={!enviando} textoAvancar={enviando ? 'Gerando plano...' : 'Gerar meu plano'} />
    </form>
  )
}

function Linha({ label, valor }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate pb-2.5">
      <span className="text-muted">{label}</span>
      <span className="text-right text-offwhite">{valor}</span>
    </div>
  )
}
