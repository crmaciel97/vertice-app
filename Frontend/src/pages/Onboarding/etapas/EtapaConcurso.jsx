import Input from '../../../components/Input.jsx'
import NavegacaoEtapa from '../NavegacaoEtapa.jsx'

// Perguntas 1 e 2 do onboarding: concurso-alvo, cargo, órgão, banca, data da prova
// e se já existe edital (upload de PDF fica disponível de verdade na Fase 3, quando o
// Motor Vértice processa o conteúdo — aqui só coletamos a intenção).
export default function EtapaConcurso({ respostas, atualizar, avancar }) {
  const c = respostas.concurso

  function set(campo, valor) {
    atualizar('concurso', { ...c, [campo]: valor })
  }

  function aoEnviar(e) {
    e.preventDefault()
    avancar()
  }

  return (
    <form onSubmit={aoEnviar}>
      <p className="eyebrow">1 DE 8 · CONCURSO-ALVO</p>
      <h1 className="mt-2 font-display text-2xl font-bold">Para qual concurso você está estudando?</h1>
      <p className="mt-2 text-sm text-muted">
        Se você tiver mais de um concurso ativo, pode adicionar os outros depois — comece pelo que é prioridade agora.
      </p>

      <div className="mt-6 space-y-4">
        <Input
          label="Nome do concurso"
          placeholder="Ex: Receita Federal, TRF 3ª Região..."
          required
          value={c.nome}
          onChange={(e) => set('nome', e.target.value)}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Cargo" placeholder="Ex: Auditor Fiscal" value={c.cargo} onChange={(e) => set('cargo', e.target.value)} />
          <Input label="Órgão" placeholder="Ex: RFB" value={c.orgao} onChange={(e) => set('orgao', e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Banca (se souber)" placeholder="Ex: FGV, Cebraspe..." value={c.banca} onChange={(e) => set('banca', e.target.value)} />
          <Input
            label="Data da prova (se souber)"
            type="date"
            value={c.dataProva}
            onChange={(e) => set('dataProva', e.target.value)}
          />
        </div>
      </div>

      <NavegacaoEtapa podeAvancar={c.nome.trim().length > 0} />
    </form>
  )
}
