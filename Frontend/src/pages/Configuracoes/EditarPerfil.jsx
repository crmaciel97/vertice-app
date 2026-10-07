import { useState } from 'react'
import { api } from '../../services/api.js'
import Input from '../../components/Input.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

// Item 16: edição de perfil do usuário em Configurações — nome, telefone, data de
// nascimento, bio, cargo-alvo e tema. E-mail/senha continuam só pelo Supabase Auth.
export default function EditarPerfil() {
  const { profile, recarregarProfile } = useAuth()
  const [editando, setEditando] = useState(false)
  const [form, setForm] = useState({
    nomeCompleto: profile?.nome_completo ?? '',
    telefone: profile?.telefone ?? '',
    dataNascimento: profile?.data_nascimento ?? '',
    bio: profile?.bio ?? '',
    cargoAlvo: profile?.cargo_alvo ?? '',
  })
  const [salvando, setSalvando] = useState(false)

  function set(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }))
  }

  async function salvar(e) {
    e.preventDefault()
    setSalvando(true)
    try {
      await api.put('/profile/me', form)
      await recarregarProfile()
      setEditando(false)
    } finally {
      setSalvando(false)
    }
  }

  if (!editando) {
    return (
      <div className="card border-slate-2">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold">Seu perfil</h2>
          <button onClick={() => setEditando(true)} className="text-xs text-electric-cyan hover:underline">
            editar
          </button>
        </div>
        <div className="mt-3 space-y-1 text-sm">
          <p className="text-offwhite">{profile?.nome_completo || 'Nome não informado'}</p>
          {profile?.cargo_alvo && <p className="text-muted">Cargo-alvo: {profile.cargo_alvo}</p>}
          {profile?.telefone && <p className="text-muted">{profile.telefone}</p>}
          {profile?.bio && <p className="mt-2 text-muted">{profile.bio}</p>}
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={salvar} className="card border-slate-2">
      <p className="eyebrow">EDITAR PERFIL</p>
      <div className="mt-4 space-y-4">
        <Input label="Nome completo" value={form.nomeCompleto} onChange={(e) => set('nomeCompleto', e.target.value)} />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Telefone" value={form.telefone} onChange={(e) => set('telefone', e.target.value)} />
          <Input
            label="Data de nascimento"
            type="date"
            value={form.dataNascimento}
            onChange={(e) => set('dataNascimento', e.target.value)}
          />
        </div>
        <Input label="Cargo-alvo" value={form.cargoAlvo} onChange={(e) => set('cargoAlvo', e.target.value)} placeholder="Ex: Analista Judiciário" />
        <label className="block">
          <span className="mb-1.5 block font-display text-sm font-medium text-offwhite">Bio</span>
          <textarea
            value={form.bio}
            onChange={(e) => set('bio', e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-slate-2 bg-obsidian px-4 py-2.5 text-sm text-offwhite placeholder:text-muted focus:outline-none"
          />
        </label>
      </div>
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" onClick={() => setEditando(false)} className="text-sm text-muted hover:text-offwhite">
          Cancelar
        </button>
        <button type="submit" disabled={salvando} className="btn-primary disabled:opacity-60">
          {salvando ? 'Salvando...' : 'Salvar perfil'}
        </button>
      </div>
    </form>
  )
}
