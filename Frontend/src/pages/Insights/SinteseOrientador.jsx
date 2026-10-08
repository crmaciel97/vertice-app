// Síntese no topo da aba, tom de orientador real — não é mais um dado solto, é uma
// leitura consolidada da situação, igual o que um bom preparador diria ao olhar seus
// números: o que está indo bem, o que precisa de atenção AGORA, e um puxão de orelha
// direto quando a situação pede. Prioriza os sinais mais graves primeiro.
export default function SinteseOrientador({ projecao, materiasParaPriorizar, assuntosParados, ritmoAbaixoDoPlanejado }) {
  const pontos = []

  // 1) Prazo em risco é o alerta mais grave — sempre vem primeiro.
  if (projecao?.statusPrazo === 'nao_vai_dar_tempo') {
    pontos.push({
      nivel: 'critico',
      texto: `No ritmo atual, você não vai terminar o edital a tempo da prova — faltariam ${Math.abs(projecao.folgaDias)} dias. Isso precisa mudar essa semana, não no mês que vem.`,
    })
  } else if (projecao?.statusPrazo === 'apertado') {
    pontos.push({
      nivel: 'atencao',
      texto: `Sua folga até a prova é de só ${projecao.folgaDias} dias. Dá pra chegar lá, mas sem margem pra imprevisto — não vale a pena "folgar" essa semana.`,
    })
  }

  if (ritmoAbaixoDoPlanejado) {
    pontos.push({
      nivel: 'atencao',
      texto: 'Você está estudando menos horas do que o seu próprio plano pede. Vale olhar o que está atrapalhando — é falta de tempo real ou falta de disciplina com a agenda?',
    })
  }

  const materiasCriticas = materiasParaPriorizar.filter((m) => m.motivo === 'cobertura_baixa' || m.motivo === 'desempenho_fraco')
  if (materiasCriticas.length > 0) {
    pontos.push({
      nivel: 'atencao',
      texto: `${materiasCriticas.length > 1 ? `${materiasCriticas.length} matérias estão` : `${materiasCriticas[0].disciplina} está`} pedindo atenção redobrada: ${materiasCriticas
        .slice(0, 3)
        .map((m) => m.disciplina)
        .join(', ')}. Priorize isso na próxima sessão, não deixe pra depois.`,
    })
  }

  if (assuntosParados.length >= 5) {
    pontos.push({
      nivel: 'atencao',
      texto: `Você tem ${assuntosParados.length} assuntos parados há mais de 3 semanas. Memória sem revisão esquece — reserve um bloco só pra isso antes de avançar matéria nova.`,
    })
  }

  // Nenhum alerta: reforço positivo genuíno, não genérico.
  if (pontos.length === 0) {
    pontos.push({
      nivel: 'positivo',
      texto: projecao?.statusPrazo === 'confortavel'
        ? `Você está no caminho certo: ritmo consistente e folga de ${projecao.folgaDias} dias até a prova. Continue assim.`
        : 'Sem sinais de alerta no momento — continue com a consistência que você já tem.',
    })
  }

  const corPorNivel = {
    critico: 'border-danger/40 bg-danger/5',
    atencao: 'border-amber/40 bg-amber/5',
    positivo: 'border-performance-green/40 bg-performance-green/5',
  }
  const textoCorPorNivel = { critico: 'text-danger', atencao: 'text-amber', positivo: 'text-performance-green' }

  return (
    <div className="card border-slate-2">
      <p className="eyebrow">SÍNTESE DO ORIENTADOR</p>
      <div className="mt-3 space-y-3">
        {pontos.map((p, i) => (
          <div key={i} className={`rounded-lg border px-4 py-3 ${corPorNivel[p.nivel]}`}>
            <p className={`text-sm font-medium ${textoCorPorNivel[p.nivel]}`}>
              {p.nivel === 'critico' ? '⚠ ' : p.nivel === 'positivo' ? '✓ ' : ''}
              <span className="text-offwhite font-normal">{p.texto}</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
