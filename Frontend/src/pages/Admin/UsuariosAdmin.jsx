import { useEffect, useState } from 'react'
import { adminApi } from '../../services/adminApi.js'
import ConfirmarAcao from '../../components/ConfirmarAcao.jsx'

const PLANOS = [
  { valor: 'trial', label: 'Trial (7 dias grátis)' },
  { valor: 'essencial', label: 'Essencial' },
  { valor: 'performance', label: 'Performance' },
  { valor: 'elite', label: 'Elite' },
]

const LABEL_PLANO = Object.fromEntries(PLANOS.map((p) => [p.valor, p.label]))

const FORM_VAZIO = { email: '', nome: '', senha: '', plano: 'trial' }

export default function UsuariosAdmin() {
  const [usuarios, setUsuarios] = useState([])
  const [busca, setBusca] = useState('')
  const [filtroPlano, setFiltroPlano] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)
  const [usuarioParaExcluir, setUsuarioParaExcluir] = useState(null)

  // Formulário de criação
  const [criando, setCriando] = useState(false)
  const [form, setForm] = useState(FORM_VAZIO)
  const [erroForm, setErroForm] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [sucesso, setSucesso] = useState('')

  function carregar() {
    setCarregando(true)
    adminApi.listarUsuarios({ busca, plano: filtroPlano }).then((lista) => {
      setUsuarios(lista)
      setCarregando(false)
    })
  }

  useEffect(() => {
    const timeout = setTimeout(carregar, 300)
    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca, filtroPlano])

  async function criarUsuario(e) {
    e.preventDefault()
    setErroForm('')
    setSucesso('')
    if (!form.email) { setErroForm('Informe o e-mail.'); return }
    if (form.senha.length < 6) { setErroForm('A senha temporária precisa ter pelo menos 6 caracteres.'); return }

    setSalvando(true)
    try {
      await adminApi.criarUsuario({
        email: form.email.trim(),
        senhaTemporaria: form.senha,
        nomeCompleto: form.nome.trim() || undefined,
        plano: form.plano,
      })
      setSucesso(`Conta criada: ${form.email.trim()} · plano ${LABEL_PLANO[form.plano]}`)
      setForm(FORM_VAZIO)
      setCriando(false)
      carregar()
    } catch (err) {
      setErroForm(err.message)
    } finally {
      setSalvando(false)
    }
  }

  async function mudarPlano(usuario, plano) {
    setErro(null)
    try {
      await adminApi.editarUsuario(usuario.id, { plano })
      setUsuarios((prev) => prev.map((u) => (u.id === usuario.id ? { ...u, perfil: { ...u.perfil, plano } } : u)))
    } catch (err) {
      setErro(err.message)
    }
  }

  async function alternarCongelamento(usuario) {
    setErro(null)
    const novoEstado = !usuario.congelado
    try {
      await adminApi.congelarUsuario(usuario.id, novoEstado)
      setUsuarios((prev) => prev.map((u) => (u.id === usuario.id ? { ...u, congelado: novoEstado } : u)))
    } catch (err) {
      setErro(err.message)
    }
  }

  async function excluir(usuario) {
    setErro(null)
    try {
      await adminApi.excluirUsuario(usuario.id)
      setUsuarios((prev) => prev.filter((u) => u.id !== usuario.id))
    } catch (err) {
      setErro(err.message)
    } finally {
      setUsuarioParaExcluir(null)
    }
  }

  return (
    <div className="mt-6">
      {/* Formulário de criação */}
      {criando ? (
        <form onSubmit={criarUsuario} className="card mb-6 border-performance-green/30 bg-performance-green/5">
          <p className="eyebrow text-performance-green">NOVO USUÁRIO</p>
          <p className="mt-1 text-xs text-muted">
            A conta é criada com e-mail já confirmado. O usuário entra com a senha temporária e é obrigado a criar
            uma nova antes de usar o sistema.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-muted">E-mail *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="usuario@email.com"
                className="w-full rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Nome completo</label>
              <input
                type="text"
                value={form.nome}
                onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
                placeholder="Opcional"
                className="w-full rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Senha temporária *</label>
              <input
                type="text"
                required
                value={form.senha}
                onChange={(e) => setForm((f) => ({ ...f, senha: e.target.value }))}
                placeholder="Mínimo 6 caracteres"
                className="w-full rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">Plano *</label>
              <select
                value={form.plano}
                onChange={(e) => setForm((f) => ({ ...f, plano: e.target.value }))}
                className="w-full rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
              >
                {PLANOS.map((p) => (
                  <option key={p.valor} value={p.valor}>{p.label}</option>
                ))}
              </select>
            </div>
          </div>

          {erroForm && <p className="mt-3 text-sm text-danger">{erroForm}</p>}

          <div className="mt-4 flex justify-end gap-3">
            <button type="button" onClick={() => { setCriando(false); setErroForm('') }} className="text-sm text-muted hover:text-offwhite">
              Cancelar
            </button>
            <button type="submit" disabled={salvando} className="btn-primary disabled:opacity-60">
              {salvando ? 'Criando...' : 'Criar conta'}
            </button>
          </div>
        </form>
      ) : (
        <button onClick={() => { setCriando(true); setSucesso('') }} className="btn-primary mb-4">
          + Criar usuário com senha temporária
        </button>
      )}

      {sucesso && (
        <div className="mb-4 rounded-lg border border-performance-green/30 bg-performance-green/10 px-3 py-2 text-sm text-performance-green">
          ✓ {sucesso}
        </div>
      )}

      {/* Filtros */}
      <div className="flex flex-wrap gap-3">
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por e-mail..."
          className="flex-1 rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite placeholder:text-muted"
        />
        <select
          value={filtroPlano}
          onChange={(e) => setFiltroPlano(e.target.value)}
          className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
        >
          <option value="">Todos os planos</option>
          {PLANOS.map((p) => (
            <option key={p.valor} value={p.valor}>{p.label}</option>
          ))}
        </select>
      </div>

      {erro && <p className="mt-3 text-sm text-danger">{erro}</p>}

      {/* Lista */}
      <div className="mt-4 space-y-2">
        {carregando ? (
          <p className="text-sm text-muted">Carregando...</p>
        ) : usuarios.length === 0 ? (
          <p className="text-sm text-muted">Nenhum usuário encontrado.</p>
        ) : (
          usuarios.map((u) => (
            <div key={u.id} className="card border-slate-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-offwhite">{u.email}</p>
                  <p className="text-xs text-muted">
                    {u.perfil?.nome_completo ?? '(sem nome)'} · criado em {new Date(u.criadoEm).toLocaleDateString('pt-BR')}
                    {u.congelado && <span className="ml-2 text-danger">· CONGELADO</span>}
                    {u.perfil?.deve_trocar_senha && <span className="ml-2 text-amber">· aguardando 1º acesso</span>}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={u.perfil?.plano ?? 'trial'}
                    onChange={(e) => mudarPlano(u, e.target.value)}
                    className="rounded-lg border border-slate-2 bg-obsidian px-2 py-1.5 text-xs text-offwhite"
                  >
                    {PLANOS.map((p) => (
                      <option key={p.valor} value={p.valor}>{p.label}</option>
                    ))}
                  </select>

                  <button
                    onClick={() => alternarCongelamento(u)}
                    className={`rounded-lg border px-3 py-1.5 text-xs ${
                      u.congelado ? 'border-performance-green text-performance-green' : 'border-amber text-amber'
                    }`}
                  >
                    {u.congelado ? 'Descongelar' : 'Congelar'}
                  </button>

                  <button onClick={() => setUsuarioParaExcluir(u)} className="rounded-lg border border-danger px-3 py-1.5 text-xs text-danger">
                    Excluir
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmarAcao
        aberto={!!usuarioParaExcluir}
        titulo="Excluir conta"
        mensagem={
          usuarioParaExcluir
            ? `Excluir permanentemente a conta de ${usuarioParaExcluir.email}? Isso apaga todos os dados dele e não pode ser desfeito.`
            : ''
        }
        textoConfirmar="Excluir permanentemente"
        perigo
        aoConfirmar={() => excluir(usuarioParaExcluir)}
        aoCancelar={() => setUsuarioParaExcluir(null)}
      />
    </div>
  )
}
