import { useRef, useState, type DragEvent } from 'react'
import { FolderArchive, FolderClosed, LoaderCircle, ShieldCheck, Upload } from 'lucide-react'

const ARCHIVE = [
  ['riotAccount/', 'Cuenta e inicios de sesión'],
  ['leagueoflegends/', 'Chat, tienda, reportes'],
  ['penalties/', 'Sanciones'],
  ['valorant/', 'Partidas y compras'],
  ['legendsofruneterra/', 'Partidas y cartas'],
  ['wildrift/', 'Inventario y partidas'],
  ['2XKO/', 'Partidas y progreso'],
  ['zendesk/', 'Tickets de soporte'],
]

export function Landing({ onFile, loading, error }: { onFile: (f: File) => void; loading: boolean; error: string | null }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setOver(false)
    const file = e.dataTransfer.files[0]
    if (file) onFile(file)
  }

  return (
    <main className="landing">
      <div className="landing-inner enter">
        <div>
          <div className="brand" style={{ padding: 0 }}>
            <span className="brand-mark"><FolderArchive size={13} strokeWidth={2} /></span>
            <span className="brand-name">Riot Account Reader</span>
          </div>
          <h1>Todo lo que Riot guarda de tu cuenta, ordenado</h1>
          <p className="lede">
            Abre el zip de tu solicitud de datos personales y recorre tus chats, compras, inicios de sesión, sanciones y reportes sin pelearte con cientos de JSON
          </p>
          <div className="actions">
            <button className="button primary" type="button" onClick={() => input.current?.click()} disabled={loading}>
              <Upload size={16} strokeWidth={1.5} aria-hidden />
              Abrir el zip
            </button>
            <a href="https://support.riotgames.com/en-us/riot/account/request-personal-account-data-and-history" target="_blank" rel="noreferrer">
              Cómo pedir tus datos a Riot
            </a>
          </div>
          <p className="privacy">
            <ShieldCheck size={16} strokeWidth={1.5} aria-hidden />
            <span>El archivo se lee en tu navegador. No se sube a ningún servidor y nada se guarda al cerrar la pestaña.</span>
          </p>
        </div>

        <div
          className={`drop ${over ? 'is-over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setOver(true) }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
        >
          <div className="drop-inner">
            <div className="drop-top">
              <span className="source" style={{ fontSize: 13 }}><span>Usuario-TAG.zip</span></span>
              <span className="tag">JSON</span>
            </div>
            <div className="archive" aria-hidden>
              {ARCHIVE.map(([folder, what]) => (
                <div className="archive-row" key={folder}>
                  <FolderClosed size={16} strokeWidth={1.5} />
                  <span>{folder}</span>
                  <span className="what">{what}</span>
                </div>
              ))}
            </div>
            <div className="drop-foot">
              {loading ? (
                <span className="loading"><LoaderCircle size={16} className="spin" aria-hidden /> Leyendo el archivo</span>
              ) : (
                <span>Suelta el zip aquí o usa el botón</span>
              )}
            </div>
            {error && <div className="error" role="alert">{error}</div>}
          </div>
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept=".zip,application/zip"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onFile(f)
          e.target.value = ''
        }}
      />
    </main>
  )
}
