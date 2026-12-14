import { useRef, useState, type DragEvent, type ReactNode } from 'react'
import { FolderArchive, FolderClosed, LoaderCircle, ShieldCheck, Upload } from 'lucide-react'
import { t } from '../i18n'

const FOLDERS = ['riotAccount', 'leagueoflegends', 'penalties', 'valorant', 'legendsofruneterra', 'wildrift', '2XKO', 'zendesk'] as const

export function Landing({ onFile, loading, error, topRight, footer }: {
  onFile: (f: File) => void
  loading: boolean
  error: string | null
  topRight: ReactNode
  footer: ReactNode
}) {
  const l = t().landing
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setOver(false)
    const file = e.dataTransfer.files[0]
    if (file) onFile(file)
  }

  return (
    <>
      <div className="landing-top">{topRight}</div>
      <main className="landing">
        <div className="landing-inner enter">
          <div>
            <div className="brand" style={{ padding: 0 }}>
              <span className="brand-mark"><FolderArchive size={13} strokeWidth={2} /></span>
              <span className="brand-name">Riot Account Reader</span>
            </div>
            <h1>{l.title}</h1>
            <p className="lede">{l.lede}</p>
            <div className="actions">
              <button className="button primary" type="button" onClick={() => input.current?.click()} disabled={loading}>
                <Upload size={16} strokeWidth={1.5} aria-hidden />
                {l.open}
              </button>
              <a href="https://support.riotgames.com/en-us/riot/account/request-personal-account-data-and-history" target="_blank" rel="noreferrer">
                {l.howTo}
              </a>
            </div>
            <p className="privacy">
              <ShieldCheck size={16} strokeWidth={1.5} aria-hidden />
              <span>{l.privacy}</span>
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
                <span className="source" style={{ fontSize: 13 }}><span>Username-TAG.zip</span></span>
                <span className="tag">JSON</span>
              </div>
              <div className="archive" aria-hidden>
                {FOLDERS.map((folder) => (
                  <div className="archive-row" key={folder}>
                    <FolderClosed size={16} strokeWidth={1.5} />
                    <span>{folder}/</span>
                    <span className="what">{l.archive[folder]}</span>
                  </div>
                ))}
              </div>
              <div className="drop-foot">
                {loading ? (
                  <span className="loading"><LoaderCircle size={16} className="spin" aria-hidden /> {l.reading}</span>
                ) : (
                  <span>{l.drop}</span>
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
      <div className="landing-footer">{footer}</div>
    </>
  )
}
