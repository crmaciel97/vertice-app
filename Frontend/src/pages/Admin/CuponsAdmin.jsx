import { useEffect, useState } from 'react'
import { adminApi } from '../../services/adminApi.js'

const PLANOS = ['essencial', 'performance', 'elite']

export default function CuponsAdmin() {
  const [cupons, setCupons] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [criando, setCriando] = useState(false)
  const [form, setForm] = useState({ codigo: '', descricao: '', percentualDesconto: '', planoLiberado: '', usosMaximos: '' })
  const [aplicandoId, setAplicandoId] = useState(null)
  const [emailAplicar, setEmailAplicar] = useState('')
  const [erro, setErro] = useState(null)

  useEffect(() => {
    adminApi.listarCupons().then((lista) => {
      setCupons(lista)
      setCarregando(false)
    })
  }, [])

  async function criar(e) {
    e.preventDefault()
    if (!form.codigo.trim()) return
    const novo = await adminApi.criarCupom({
      codigo: form.codigo,
      descricao: form.descricao || undefined,
      percentualDesconto: form.percentualDesconto ? Number(form.percentualDesconto) : undefined,
      planoLiberado: form.planoLiberado || undefined,
      usosMaximos: form.usosMaximos ? Number(form.usosMaximos) : undefined,
    })
    setCupons((prev) => [novo, ...prev])
    setForm({ codigo: '', descricao: '', percentualDesconto: '', planoLiberado: '', usosMaximos: '' })
    setCriando(false)
  }

  async function alternarAtivo(cupom) {
    const atualizado = await adminApi.atualizarCupom(cupom.id, !cupom.ativo)
    setCupons((prev) => prev.map((c) => (c.id === cupom.id ? atualizado : c)))
  }

  async function remover(id) {
    await adminApi.removerCupom(id)
    setCupons((prev) => prev.filter((c) => c.id !== id))
  }

  async function aplicar(cupomId) {
    setErro(null)
    if (!emailAplicar.trim()) return
    try {
      // precisa do userId — resolve por e-mail buscando na lista de usuários via adminApi
      const usuarios = await adminApi.listarUsuarios({ busca: emailAplicar.trim() })
      const usuario = usuarios.find((u) => u.email.toLowerCase() === emailAplicar.trim().toLowerCase())
      if (!usuario) {
        setErro('Nenhum usuário encontrado com esse e-mail exato.')
        return
      }
      await adminApi.aplicarCupom(cupomId, usuario.id)
      setAplicandoId(null)
      setEmailAplicar('')
      const atualizados = await adminApi.listarCupons()
      setCupons(atualizados)
    } catch (err) {
      setErro(err.message)
    }
  }

  return (
    <div className="mt-6">
      {erro && <p className="mb-3 text-sm text-danger">{erro}</p>}

      <div className="space-y-2">
        {carregando ? (
          <p className="text-sm text-muted">Carregando...</p>
        ) : cupons.length === 0 ? (
          <p className="text-sm text-muted">Nenhum cupom criado ainda.</p>
        ) : (
          cupons.map((c) => (
            <div key={c.id} className="card border-slate-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-sm font-semibold text-offwhite">
                    {c.codigo} {!c.ativo && <span className="text-muted">(inativo)</span>}
                  </p>
                  <p className="text-xs text-muted">
                    {c.descricao ?? 'sem descrição'} ·{' '}
                    {c.plano_liberado ? `libera plano ${c.plano_liberado}` : c.percentual_desconto ? `${c.percentual_desconto}% off` : 'sem efeito definido'}{' '}
                    · usos: {c.usos_atuais}
                    {c.usos_maximos ? `/${c.usos_maximos}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setAplicandoId(aplicandoId === c.id ? null : c.id)} className="btn-secondary px-3 py-1.5 text-xs">
                    Aplicar a usuário
                  </button>
                  <button
                    onClick={() => alternarAtivo(c)}
                    className={`rounded-lg border px-3 py-1.5 text-xs ${c.ativo ? 'border-amber text-amber' : 'border-performance-green text-performance-green'}`}
                  >
                    {c.ativo ? 'Desativar' : 'Ativar'}
                  </button>
                  <button onClick={() => remover(c.id)} className="rounded-lg border border-danger px-3 py-1.5 text-xs text-danger">
                    Excluir
                  </button>
                </div>
              </div>

              {aplicandoId === c.id && (
                <div className="mt-3 flex gap-2 border-t border-slate pt-3">
                  <input
                    value={emailAplicar}
                    onChange={(e) => setEmailAplicar(e.target.value)}
                    placeholder="e-mail exato do usuário"
                    className="flex-1 rounded-lg border border-slate-2 bg-obsidian px-3 py-1.5 text-xs text-offwhite placeholder:text-muted"
                  />
                  <button onClick={() => aplicar(c.id)} className="btn-primary px-3 py-1.5 text-xs">
                    Confirmar
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {criando ? (
        <form onSubmit={criar} className="card mt-4 border-slate-2">
          <p className="eyebrow">NOVO CUPOM</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <input
              value={form.codigo}
              onChange={(e) => setForm((f) => ({ ...f, codigo: e.target.value }))}
              placeholder="Código (ex: PROMO2026)"
              className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted"
            />
            <input
              value={form.descricao}
              onChange={(e) => setForm((f) => ({ ...f, descricao: e.target.value }))}
              placeholder="Descrição (opcional)"
              className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted"
            />
            <select
              value={form.planoLiberado}
              onChange={(e) => setForm((f) => ({ ...f, planoLiberado: e.target.value }))}
              className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
            >
              <option value="">Sem plano liberado</option>
              {PLANOS.map((p) => (
                <option key={p} value={p}>
                  Libera plano {p}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={form.usosMaximos}
              onChange={(e) => setForm((f) => ({ ...f, usosMaximos: e.target.value }))}
              placeholder="Usos máximos (opcional)"
              className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted"
            />
          </div>
          <div className="mt-4 flex justify-end gap-3">
            <button type="button" onClick={() => setCriando(false)} className="text-sm text-muted hover:text-offwhite">
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              Criar cupom
            </button>
          </div>
        </form>
      ) : (
        <button onClick={() => setCriando(true)} className="btn-primary mt-4 w-full">
          + Criar cupom
        </button>
      )}
    </div>
  )
}
