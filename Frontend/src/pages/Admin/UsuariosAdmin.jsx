import { useEffect, useState } from 'react'
import { adminApi } from '../../services/adminApi.js'
import ConfirmarAcao from '../../components/ConfirmarAcao.jsx'

const PLANOS = ['trial', 'essencial', 'performance', 'elite']

export default function UsuariosAdmin() {
  const [usuarios, setUsuarios] = useState([])
  const [busca, setBusca] = useState('')
  const [filtroPlano, setFiltroPlano] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [editandoId, setEditandoId] = useState(null)
  const [erro, setErro] = useState(null)
  const [usuarioParaExcluir, setUsuarioParaExcluir] = useState(null)

  function carregar() {
    setCarregando(true)
    adminApi.listarUsuarios({ busca, plano: filtroPlano }).then((lista) => {
      setUsuarios(lista)
      setCarregando(false)
    })
  }

  useEffect(() => {
    const timeout = setTimeout(carregar, 300) // debounce da busca
    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busca, filtroPlano])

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
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {erro && <p className="mt-3 text-sm text-danger">{erro}</p>}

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
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={u.perfil?.plano ?? 'trial'}
                    onChange={(e) => mudarPlano(u, e.target.value)}
                    className="rounded-lg border border-slate-2 bg-obsidian px-2 py-1.5 text-xs text-offwhite"
                  >
                    {PLANOS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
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
