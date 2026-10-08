function formatarData(iso) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

const STATUS_CONFIG = {
  confortavel: { cor: 'text-performance-green', borda: 'border-performance-green/30', bg: 'bg-performance-green/5', label: 'NO PRAZO' },
  apertado: { cor: 'text-amber', borda: 'border-amber/30', bg: 'bg-amber/5', label: 'PRAZO APERTADO' },
  nao_vai_dar_tempo: { cor: 'text-danger', borda: 'border-danger/30', bg: 'bg-danger/5', label: 'NÃO VAI DAR TEMPO NO RITMO ATUAL' },
  prova_chegou: { cor: 'text-danger', borda: 'border-danger/30', bg: 'bg-danger/5', label: 'A PROVA JÁ CHEGOU' },
}

// Card mais importante do Dashboard (pedido explícito do usuário): calcula se o aluno
// vai terminar o edital a tempo da prova, cruzando cobertura real, velocidade real
// (média móvel de 4 semanas) e ritmo planejado (modelo de estudo) — ver
// motorVerticeController.js::obterProjecao e motorVertice.js::calcularProjecaoConclusao
// pra lógica completa. Nunca promete falsa precisão: sempre mostra um intervalo, nunca
// uma data única, com a banda de confiança proporcional à quantidade de dado real.
export default function CardProjecaoConclusao({ projecao }) {
  if (!projecao) return null

  if (projecao.editalVazio) {
    return (
      <div className="card border-slate-2">
        <p className="eyebrow">PROJEÇÃO DE CONCLUSÃO DO EDITAL</p>
        <p className="mt-2 text-sm text-muted">
          Cadastre matérias e assuntos no Edital para o Vértice começar a projetar sua data de conclusão.
        </p>
      </div>
    )
  }

  if (projecao.concluido) {
    return (
      <div className="card border-performance-green/30 bg-performance-green/5">
        <p className="eyebrow">PROJEÇÃO DE CONCLUSÃO DO EDITAL</p>
        <p className="mt-2 font-display text-lg font-semibold text-performance-green">Edital 100% consolidado. 🎉</p>
      </div>
    )
  }

  if (projecao.semDadosSuficientes) {
    return (
      <div className="card border-slate-2">
        <p className="eyebrow">PROJEÇÃO DE CONCLUSÃO DO EDITAL</p>
        <p className="mt-2 text-sm text-offwhite">Cobertura atual: {projecao.coberturaAtual}%</p>
        <p className="mt-1 text-sm text-muted">
          {projecao.velocidadeParada
            ? 'Você não registrou progresso nas últimas 4 semanas — sem atividade recente, não dá pra projetar uma data confiável.'
            : 'Ainda sem dados suficientes — estude mais algumas semanas para o Vértice estimar sua data com confiança.'}
        </p>
      </div>
    )
  }

  const status = projecao.statusPrazo ? STATUS_CONFIG[projecao.statusPrazo] : null

  return (
    <div className={`card ${status ? status.borda : 'border-slate-2'} ${status ? status.bg : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow">PROJEÇÃO DE CONCLUSÃO DO EDITAL</p>
        {status && <span className={`font-mono text-[10px] font-semibold ${status.cor}`}>{status.label}</span>}
      </div>

      <p className="mt-3 text-sm">
        No seu ritmo atual (cobertura {projecao.coberturaAtual}%), o edital termina entre{' '}
        <span className="font-mono font-semibold text-offwhite">{formatarData(projecao.dataMin)}</span> e{' '}
        <span className="font-mono font-semibold text-offwhite">{formatarData(projecao.dataMax)}</span>.
      </p>

      {projecao.diasAteProva !== undefined && (
        <div className="mt-3 border-t border-slate pt-3 text-sm">
          {projecao.statusPrazo === 'confortavel' && (
            <p className="text-muted">
              A prova é em <span className="text-offwhite">{projecao.diasAteProva} dias</span> — você termina com{' '}
              <span className="font-semibold text-performance-green">{projecao.folgaDias} dias de folga</span>, mesmo no pior
              cenário.
            </p>
          )}
          {projecao.statusPrazo === 'apertado' && (
            <p className="text-muted">
              A prova é em <span className="text-offwhite">{projecao.diasAteProva} dias</span> — sua folga é de só{' '}
              <span className="font-semibold text-amber">{projecao.folgaDias} dias</span>. Qualquer imprevisto pode te atrasar;
              vale considerar aumentar o ritmo agora, enquanto ainda dá.
            </p>
          )}
          {projecao.statusPrazo === 'nao_vai_dar_tempo' && (
            <p className="text-danger">
              No ritmo atual, você terminaria <span className="font-semibold">{Math.abs(projecao.folgaDias)} dias depois</span>{' '}
              da prova. Pra chegar a tempo, sua velocidade precisa subir para{' '}
              <span className="font-semibold">~{projecao.velocidadeNecessariaPorSemana} pontos de cobertura/semana</span> (acima
              da sua média atual).
            </p>
          )}
          {projecao.statusPrazo === 'prova_chegou' && <p className="text-danger">A data da prova já passou ou é hoje.</p>}
        </div>
      )}

      {projecao.ritmoAbaixoDoPlanejado && (
        <div className="mt-3 rounded-lg bg-obsidian/60 px-3 py-2 text-xs text-amber">
          Seu modelo de estudo planeja <span className="font-semibold">{projecao.horasSemanaisPlanejadas}h/semana</span>, mas
          você estudou só <span className="font-semibold">{projecao.horasEstudadasUltimaSemana}h</span> na última semana — isso
          provavelmente está puxando sua projeção pra trás.
        </div>
      )}

      {projecao.projecaoPeloCronograma && !projecao.projecaoPeloCronograma.semHorasAlocadas && (
        <div className="mt-3 rounded-lg border border-electric-cyan/20 bg-electric-cyan/5 px-3 py-2.5 text-sm">
          <p className="font-mono text-[10px] text-electric-cyan">DIANTE DO SEU PLANEJAMENTO DE ESTUDO</p>
          <p className="mt-1 text-offwhite">
            Com as <span className="font-semibold">{projecao.projecaoPeloCronograma.horasSemanaisNoCronograma}h/semana</span>{' '}
            que você montou no Cronograma, a projeção é concluir o edital em{' '}
            <span className="font-mono font-semibold text-electric-cyan">{formatarData(projecao.projecaoPeloCronograma.dataEstimada)}</span>
            {projecao.projecaoPeloCronograma.folgaDias !== undefined && (
              <>
                {' '}—{' '}
                {projecao.projecaoPeloCronograma.vaiDarTempo ? (
                  <span className="text-performance-green">
                    {projecao.projecaoPeloCronograma.folgaDias} dias de folga antes da prova.
                  </span>
                ) : (
                  <span className="text-danger">
                    {Math.abs(projecao.projecaoPeloCronograma.folgaDias)} dias depois da prova — esse cronograma não é
                    suficiente, vale aumentar as horas/semana ou revisar o plano.
                  </span>
                )}
              </>
            )}
          </p>
        </div>
      )}

      {projecao.projecaoPeloCronograma?.semHorasAlocadas && (
        <div className="mt-3 rounded-lg border border-amber/20 bg-amber/5 px-3 py-2.5 text-xs text-amber">
          Você ainda não tem nenhum bloco de "Estudo" no Cronograma — gere sua agenda automática para ver a projeção baseada
          no seu planejamento real.
        </div>
      )}

      <p className="mt-3 text-[11px] text-muted">
        Baseado em {projecao.semanasComDado} semana(s) de atividade recente — quanto mais semanas de dado real, mais estreito
        fica o intervalo.
      </p>
    </div>
  )
}
