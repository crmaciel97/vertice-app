export default function SeletorConcurso({ concursos, valor, aoMudar }) {
  if (concursos.length <= 1) return null

  return (
    <select
      value={valor ?? ''}
      onChange={(e) => aoMudar(e.target.value)}
      className="rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-sm text-offwhite"
    >
      {concursos.map((c) => (
        <option key={c.id} value={c.id}>
          {c.nome_concurso}
        </option>
      ))}
    </select>
  )
}
