import { useEffect, useState } from 'react'

const DURACOES = {
  pomodoro: { foco: 25 * 60, pausa: 5 * 60 },
  '52_17': { foco: 52 * 60, pausa: 17 * 60 },
  ciclo_90min: { foco: 90 * 60, pausa: 20 * 60 }, // ciclo ultradiano — blocos de alta energia do cérebro
}

// Alterna foco/pausa automaticamente para técnicas com intervalo fixo (Pomodoro, 52/17,
// ciclo de 90min) ou configurado pelo usuário (Timeboxing, via `configuracao`).
// Para livre/flowtime, o componente que usa isso simplesmente ignora a fase.
export function usePomodoro(tecnica, configuracao) {
  const duracoes =
    tecnica === 'timeboxing' && configuracao?.focoMinutos
      ? { foco: configuracao.focoMinutos * 60, pausa: (configuracao.pausaMinutos ?? 0) * 60 }
      : DURACOES[tecnica]
  const [fase, setFase] = useState('foco')
  const [segundosRestantes, setSegundosRestantes] = useState(duracoes?.foco ?? 0)
  const [ciclosCompletos, setCiclosCompletos] = useState(0)

  useEffect(() => {
    if (!duracoes) return
    setFase('foco')
    setSegundosRestantes(duracoes.foco)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tecnica, duracoes?.foco, duracoes?.pausa])

  function tick(rodando) {
    if (!rodando || !duracoes) return
    setSegundosRestantes((s) => {
      if (s > 1) return s - 1
      // fase acabou: alterna (a menos que a pausa seja 0 — Timeboxing sem intervalo
      // configurado é um bloco único que simplesmente termina, sem virar pausa)
      if (fase === 'foco') {
        if (duracoes.pausa <= 0) return 0
        setFase('pausa')
        setCiclosCompletos((c) => c + 1)
        return duracoes.pausa
      }
      setFase('foco')
      return duracoes.foco
    })
  }

  function formatarRestante() {
    const m = String(Math.floor(segundosRestantes / 60)).padStart(2, '0')
    const s = String(segundosRestantes % 60).padStart(2, '0')
    return `${m}:${s}`
  }

  return { ativo: !!duracoes, fase, segundosRestantes, formatadoRestante: formatarRestante(), ciclosCompletos, tick }
}
