import type { Account, Dataset, GameId } from '../lib/model'
import { GAME_NAMES, summarizeMatches } from '../lib/model'
import { label } from '../lib/labels'
import { monthlyBars } from '../lib/series'
import { formatDate, formatNumber, parseDate } from '../lib/values'
import { ChartCard } from '../components/ChartCard'
import { DataTable } from '../components/DataTable'
import { RecordView } from '../components/Record'
import { Card, Empty, PageHead, Section, Source, Stat } from '../components/ui'
import type { Route } from '../App'

/** Per-match chat files are shown in the Chat view, not one section each. */
export const isChatFile = (d: Dataset) => /\/(successes|failures)\//.test(d.key) || /chat_logs_v2/.test(d.key)

function MatchBlock({ ds }: { ds: Dataset }) {
  const s = summarizeMatches(ds)
  if (!s) return null
  const bars = monthlyBars((ds.rows ?? []).map((r) => ({ date: parseDate(r.game_start_time_utc ?? r.game_end_time_utc ?? r.start_time) })))
  const decided = s.outcomes.filter(([o]) => /win|victory|loss|defeat/i.test(o))
  const wins = decided.filter(([o]) => /win|victory/i.test(o)).reduce((n, [, c]) => n + c, 0)
  const decidedTotal = decided.reduce((n, [, c]) => n + c, 0)

  return (
    <>
      <div className="grid stats" style={{ marginBottom: 16 }}>
        <Stat label="Partidas" value={formatNumber(s.total)} note={`${formatDate(s.first)} – ${formatDate(s.last)}`} />
        {decidedTotal > 0 && <Stat label="Porcentaje de victorias" value={`${Math.round((wins / decidedTotal) * 100)} %`} note={`${formatNumber(wins)} de ${formatNumber(decidedTotal)} con resultado`} />}
        {s.hours !== null && <Stat label="Tiempo jugado" value={`${formatNumber(Math.round(s.hours))} h`} note="Según la duración de cada partida" />}
        <Stat label="Resultados" value={formatNumber(s.outcomes.length)} note={s.outcomes.map(([o, n]) => `${label(o)} ${formatNumber(n)}`).join(' · ')} />
      </div>
      {bars.length > 1 && <div style={{ marginBottom: 16 }}><ChartCard title="Partidas por mes" bars={bars} height={240} /></div>}
    </>
  )
}

function DatasetSection({ ds }: { ds: Dataset }) {
  return (
    <Section title={ds.title} source={ds.path}>
      {ds.empty ? (
        <Empty>Este archivo viene vacío en tu export</Empty>
      ) : ds.rows ? (
        <>
          <MatchBlock ds={ds} />
          <DataTable rows={ds.rows} filename={ds.name} />
        </>
      ) : ds.record ? (
        <Card><RecordView record={ds.record} /></Card>
      ) : (
        <pre className="json">{String(ds.data)}</pre>
      )}
    </Section>
  )
}

export function GamePage({ account, game, go }: { account: Account; game: GameId; go: (r: Route) => void }) {
  const all = account.datasets.filter((d) => d.game === game)
  const chatFiles = all.filter(isChatFile)
  const datasets = all.filter((d) => !isChatFile(d))
  const withData = datasets.filter((d) => !d.empty)
  const empty = datasets.filter((d) => d.empty)

  return (
    <div className="enter">
      <PageHead
        title={GAME_NAMES[game]}
        sub={`${withData.length} ${withData.length === 1 ? 'archivo con datos' : 'archivos con datos'}${empty.length ? ` · ${empty.length} vacíos` : ''}`}
      />

      {chatFiles.length > 0 && (
        <Card
          title="Chat de partidas"
          source={`${chatFiles[0].path.split('/').slice(0, -1).join('/')}/`}
          actions={<button className="button" type="button" onClick={() => go('chat')}>Abrir chat</button>}
        >
          <span className="secondary">{formatNumber(chatFiles.length)} archivos, uno por partida</span>
        </Card>
      )}

      {withData.map((d) => <DatasetSection key={d.key} ds={d} />)}

      {empty.length > 0 && (
        <Section title="Sin datos en tu export">
          <Card>
            <p className="secondary" style={{ margin: '0 0 12px' }}>Riot incluye estos archivos para todas las cuentas aunque no tengas actividad en ellos</p>
            <div className="sources" style={{ flexDirection: 'column' }}>
              {empty.map((d) => (
                <div key={d.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
                  <span>{d.title}</span>
                  <Source paths={d.path} />
                </div>
              ))}
            </div>
          </Card>
        </Section>
      )}

      {!all.length && <Empty>Tu export no incluye datos de {GAME_NAMES[game]}</Empty>}
    </div>
  )
}
