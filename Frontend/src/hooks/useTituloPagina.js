import { useEffect } from 'react'

const BASE = 'Vértice'

// Define o <title> da aba enquanto a página está montada e restaura ao sair.
// Melhora a navegação (abas nomeadas) e o compartilhamento. Uso: useTituloPagina('Planos').
export default function useTituloPagina(titulo) {
  useEffect(() => {
    const anterior = document.title
    document.title = titulo ? `${titulo} · ${BASE}` : BASE
    return () => {
      document.title = anterior
    }
  }, [titulo])
}
