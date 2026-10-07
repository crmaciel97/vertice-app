import Input from '../../../components/Input.jsx'
import NavegacaoEtapa from '../NavegacaoEtapa.jsx'

export default function EtapaHorasSemanais({ respostas, atualizar, avancar, voltar }) {
  function aoEnviar(e) {
    e.preventDefault()
    avancar()
  }

  return (
    <form onSubmit={aoEnviar}>
      <p className="eyebrow">2 DE 8 · DISPONIBILIDADE</p>
      <h1 className="mt-2 font-display text-2xl font-bold">Quantas horas por semana você tem para estudar?</h1>
      <p className="mt-2 text-sm text-muted">Seja realista — o Vértice ajusta o ritmo ao que é sustentável, não ao ideal.</p>

      <div className="mt-6">
        <Input
          label="Horas semanais disponíveis"
          type="number"
          min="1"
          max="80"
          step="0.5"
          placeholder="Ex: 20"
          required
          value={respostas.horasSemanais}
          onChange={(e) => atualizar('horasSemanais', e.target.value)}
        />
      </div>

      <NavegacaoEtapa voltar={voltar} podeAvancar={Number(respostas.horasSemanais) > 0} />
    </form>
  )
}
