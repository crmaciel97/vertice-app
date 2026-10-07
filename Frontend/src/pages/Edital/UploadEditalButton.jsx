import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { editalApi } from '../../services/editalApi.js'

// Upload de PDF do edital (seção 8.4): extrai o texto, manda pra IA estruturar em
// disciplinas → assuntos → subassuntos, e leva o usuário para a tela de revisão
// OBRIGATÓRIA antes de qualquer coisa ser gravada no banco.
export default function UploadEditalButton({ targetExamId }) {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  async function aoSelecionarArquivo(e) {
    const arquivo = e.target.files?.[0]
    if (!arquivo) return

    setErro('')
    setEnviando(true)
    try {
      const resultado = await editalApi.upload(targetExamId, arquivo)
      navigate('/edital/revisar', { state: { disciplinas: resultado.disciplinas, targetExamId } })
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
      e.target.value = ''
    }
  }

  return (
    <div>
      <input ref={inputRef} type="file" accept="application/pdf" onChange={aoSelecionarArquivo} className="hidden" />
      <button onClick={() => inputRef.current?.click()} disabled={enviando} className="btn-secondary disabled:opacity-60">
        {enviando ? 'Extraindo edital com IA...' : '📄 Fazer upload do edital (PDF)'}
      </button>
      {erro && <p className="mt-2 text-sm text-danger">{erro}</p>}
    </div>
  )
}
