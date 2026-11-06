import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './styles/index.css'

// Quando um novo service worker (nova versão do app) assume o controle, recarrega a
// página UMA vez para o usuário passar a ver a versão nova na hora — sem depender de
// hard reload manual. A guarda `recarregando` evita loop de recarga. Combinado com
// skipWaiting/clientsClaim no vite.config.js, resolve o problema de "deploy no ar mas
// tela sem mudança" causado pelo cache do PWA.
if ('serviceWorker' in navigator) {
  let recarregando = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (recarregando) return
    recarregando = true
    window.location.reload()
  })
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
