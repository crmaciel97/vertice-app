import { useEffect, useState } from 'react'
import { api } from '../services/api.js'
import { formatarReais } from '../data/planos.js'
import Portal from './Portal.jsx'

// Modal de checkout: coleta o CPF (obrigatório pro Asaas gerar PIX/boleto), chama
// POST /assinatura/checkout e redireciona o aluno pra página de pagamento do Asaas
// (PIX, cartão ou boleto). O plano só é liberado quando o Asaas confirma o pagamento
// pelo webhook — aqui a gente só inicia a cobrança.
//
// Uso: controle `plano` no pai (objeto com id/nome/precoExibido) e `aoFechar`.
export default function ModalCheckout({ plano, aoFechar }) {
  const [cpf, setCpf] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !enviando && aoFechar?.()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [enviando, aoFechar])

  if (!plano) return null

  // Máscara simples de CPF (000.000.000-00) conforme o aluno digita.
  function aoDigitarCpf(valor) {
    const nums = valor.replace(/\D/g, '').slice(0, 11)
    const mascarado = nums
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
    setCpf(mascarado)
  }

  async function assinar() {
    setErro('')
    if (cpf.replace(/\D/g, '').length !== 11) {
      setErro('Digite um CPF válido (11 dígitos).')
      return
    }
    setEnviando(true)
    try {
      const { urlPagamento } = await api.post('/assinatura/checkout', { plano: plano.id, cpfCnpj: cpf })
      // Redireciona pra página segura de pagamento do Asaas (fora do nosso domínio).
      window.location.href = urlPagamento
    } catch (e) {
      setErro(e.message || 'Não foi possível iniciar o pagamento.')
      setEnviando(false)
    }
  }

  return (
    <Portal>
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-fade-in bg-obsidian/80 backdrop-blur-sm" onClick={() => !enviando && aoFechar?.()} />
      <div role="dialog" aria-modal="true" className="card relative w-full max-w-sm animate-fade-up border-slate-2 shadow-2xl">
        <p className="eyebrow">ASSINAR</p>
        <h2 className="mt-1 font-display text-lg font-bold text-offwhite">Plano {plano.nome}</h2>
        <p className="mt-1 text-sm text-muted">
          <span className="font-display text-2xl font-extrabold text-offwhite">R$ {formatarReais(plano.precoExibido)}</span>
          <span className="text-muted">/mês</span>
        </p>

        <label className="mt-5 block text-sm font-medium text-offwhite" htmlFor="cpf-checkout">
          CPF do titular
        </label>
        <input
          id="cpf-checkout"
          inputMode="numeric"
          autoComplete="off"
          placeholder="000.000.000-00"
          value={cpf}
          onChange={(e) => aoDigitarCpf(e.target.value)}
          disabled={enviando}
          className="mt-1.5 w-full rounded-lg border border-slate-2 bg-graphite/60 px-3 py-2 text-offwhite outline-none focus:border-performance-green"
        />
        <p className="mt-1.5 text-xs text-muted">Necessário para emitir PIX, boleto ou cartão com segurança.</p>

        {erro && <p className="mt-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{erro}</p>}

        <div className="mt-6 flex justify-end gap-3">
          <button onClick={aoFechar} disabled={enviando} className="text-sm text-muted transition hover:text-offwhite disabled:opacity-50">
            Cancelar
          </button>
          <button
            onClick={assinar}
            disabled={enviando}
            className="rounded-lg bg-performance-green px-4 py-2 text-sm font-semibold text-obsidian transition hover:brightness-110 disabled:opacity-60"
          >
            {enviando ? 'Gerando pagamento…' : 'Ir para o pagamento'}
          </button>
        </div>

        <p className="mt-4 text-center text-[11px] text-muted">
          Pagamento processado com segurança pela Asaas. Você escolhe PIX, cartão ou boleto na próxima tela.
        </p>
      </div>
    </div>
    </Portal>
  )
}
