import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './styles/index.css'

// Atualização do PWA (resolve "deploy no ar mas tela sem mudança", principalmente no
// app instalado no iOS, onde o service worker antigo segura a versão em cache):
// 1) quando o novo service worker assume o controle, recarrega a página UMA vez;
// 2) procura ativamente por atualização no load, ao voltar o foco pro app e a cada 60s —
//    assim a versão nova é encontrada e ativada sem o usuário precisar reinstalar/limpar.
if ('serviceWorker' in navigator) {
  let recarregando = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (recarregando) return
    recarregando = true
    window.location.reload()
  })

  navigator.serviceWorker.ready
    .then((registro) => {
      const procurarAtualizacao = () => registro.update().catch(() => {})
      procurarAtualizacao()
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') procurarAtualizacao()
      })
      setInterval(procurarAtualizacao, 60000)
    })
    .catch(() => {})
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
