import { useEffect, useRef, useState } from 'react'

// Cronômetro de tempo líquido: soma só o tempo em que está de fato rodando (pausa
// realmente para de contar, não é cosmético) — usado no Focus Mode (seção 8.7).
export function useCronometro() {
  const [segundos, setSegundos] = useState(0)
  const [rodando, setRodando] = useState(false)
  const intervalRef = useRef(null)

  useEffect(() => {
    if (rodando) {
      intervalRef.current = setInterval(() => setSegundos((s) => s + 1), 1000)
    }
    return () => clearInterval(intervalRef.current)
  }, [rodando])

  function formatar() {
    const h = String(Math.floor(segundos / 3600)).padStart(2, '0')
    const m = String(Math.floor((segundos % 3600) / 60)).padStart(2, '0')
    const s = String(segundos % 60).padStart(2, '0')
    return `${h}:${m}:${s}`
  }

  return {
    segundos,
    formatado: formatar(),
    rodando,
    iniciar: () => setRodando(true),
    pausar: () => setRodando(false),
    resetar: () => {
      setRodando(false)
      setSegundos(0)
    },
  }
}
