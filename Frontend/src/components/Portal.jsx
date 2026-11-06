import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

// Renderiza os filhos direto no <body>, fora da árvore do componente pai. Isso é o que
// garante que modais com position:fixed fiquem CENTRALIZADOS na viewport: se o modal
// ficar dentro de um elemento com transform/filter/backdrop-blur (como o fundo animado
// das páginas, FundoTec, ou o blur do layout), o navegador passa a posicionar o "fixed"
// relativo a esse ancestral — e o modal escorrega pro rodapé da tela (era o bug do
// "Trocar modelo de estudo", que aparecia lá embaixo e não dava pra clicar).
export default function Portal({ children }) {
  const [montado, setMontado] = useState(false)

  // Só renderiza no cliente, depois da montagem (document.body existe).
  useEffect(() => {
    setMontado(true)
    return () => setMontado(false)
  }, [])

  if (!montado) return null
  return createPortal(children, document.body)
}
