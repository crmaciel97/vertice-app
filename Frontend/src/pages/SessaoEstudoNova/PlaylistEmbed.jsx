import { useState } from 'react'

function extrairEmbedSpotify(url) {
  const match = url.match(/open\.spotify\.com\/(playlist|album|track)\/([a-zA-Z0-9]+)/)
  if (!match) return null
  return `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator&theme=0`
}

function extrairEmbedYoutube(url) {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|playlist\?list=)|youtu\.be\/)([a-zA-Z0-9_-]+)/)
  if (!match) return null
  const ehPlaylist = url.includes('playlist?list=')
  return ehPlaylist
    ? `https://www.youtube.com/embed/videoseries?list=${match[1]}`
    : `https://www.youtube.com/embed/${match[1]}`
}

// Item 17: colar o link de uma playlist do Spotify ou YouTube para tocar durante o
// estudo — sem precisar sair do app. Estado (url/embedUrl) é controlado pelo pai
// (SessaoEstudoNova) porque este componente é remontado ao trocar de etapa
// (CONFIGURAR -> CRONOMETRO são branches JSX distintos), e useState local perderia a
// playlist já conectada, obrigando o aluno a colar o link de novo em cada tela.
export default function PlaylistEmbed({ url, setUrl, embedUrl, setEmbedUrl }) {
  const [erro, setErro] = useState('')

  function conectar(e) {
    e.preventDefault()
    setErro('')
    const spotify = extrairEmbedSpotify(url)
    const youtube = extrairEmbedYoutube(url)

    if (spotify) return setEmbedUrl(spotify)
    if (youtube) return setEmbedUrl(youtube)
    setErro('Cole um link de playlist/álbum do Spotify ou um vídeo/playlist do YouTube.')
  }

  return (
    <div className="card border-slate-2">
      <p className="eyebrow">PLAYLIST</p>
      {!embedUrl ? (
        <form onSubmit={conectar} className="mt-2 flex gap-2">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Cole o link do Spotify ou YouTube..."
            className="flex-1 rounded-lg border border-slate-2 bg-obsidian px-3 py-2 text-xs text-offwhite placeholder:text-muted focus:outline-none"
          />
          <button type="submit" className="btn-secondary px-3 py-2 text-xs">
            Conectar
          </button>
        </form>
      ) : (
        <div className="mt-2">
          <iframe
            src={embedUrl}
            width="100%"
            height={embedUrl.includes('spotify') ? 152 : 180}
            frameBorder="0"
            allow="autoplay; encrypted-media"
            className="rounded-lg"
            title="Playlist"
          />
          <button onClick={() => setEmbedUrl(null)} className="mt-2 text-xs text-muted hover:text-offwhite">
            trocar playlist
          </button>
        </div>
      )}
      {erro && <p className="mt-2 text-xs text-danger">{erro}</p>}
    </div>
  )
}
