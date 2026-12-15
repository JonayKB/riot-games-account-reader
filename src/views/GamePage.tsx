import type { Account, Dataset, GameId } from '../lib/model'
import { datasetTitle, gameName, summarizeMatches } from '../lib/model'
import { label, t } from '../i18n'
import { monthlyBars } from '../lib/series'
import { formatDate, formatNumber, parseDate } from '../lib/values'
import { ChartCard } from '../components/ChartCard'
import { DataTable } from '../components/DataTable'
import { RecordView } from '../components/Record'
import { Card, Empty, PageHead, Section, Source, Stat } from '../components/ui'
import { CountUp } from '../components/CountUp'
import type { Route } from '../App'

/** Per-match chat files are shown in the Chat view, not one section each. */
export const isChatFile = (d: Dataset) => /\/(successes|failures)\//.test(d.key) || /chat_logs_v2/.test(d.key)

function MatchBlock({ ds }: { ds: Dataset }) {
  const g = t().game
  const s = summarizeMatches(ds)
  if (!s) return null
  const bars = monthlyBars((ds.rows ?? []).map((r) => ({ date: parseDate(r.game_start_time_utc ?? r.game_end_time_utc ?? r.start_time) })))
  const decided = s.outcomes.filter(([o]) => /win|victory|loss|defeat/i.test(o))
  const wins = decided.filter(([o]) => /win|victory/i.test(o)).reduce((n, [, c]) => n + c, 0)
  const decidedTotal = decided.reduce((n, [, c]) => n + c, 0)

  return (
    <>
      <div className="grid stats" style={{ marginBottom: 16 }}>
        <Stat label={g.matches} value={<CountUp value={s.total} format={(n) => formatNumber(Math.round(n))} />} note={`${formatDate(s.first)} – ${formatDate(s.last)}`} />
        {decidedTotal > 0 && <Stat label={g.winRate} value={`${Math.round((wins / decidedTotal) * 100)} %`} note={g.winRateNote(formatNumber(wins), formatNumber(decidedTotal))} />}
        {s.hours !== null && <Stat label={g.played} value={t().common.hours(formatNumber(Math.round(s.hours)))} note={g.playedNote} />}
        <Stat label={g.outcomes} value={formatNumber(s.outcomes.length)} note={s.outcomes.map(([o, n]) => `${label(o)} ${formatNumber(n)}`).join(' · ')} />
      </div>
      {bars.length > 1 && <div style={{ marginBottom: 16 }}><ChartCard title={g.byMonth} bars={bars} height={240} /></div>}
    </>
  )
}

function DatasetSection({ ds }: { ds: Dataset }) {
  return (
    <Section title={datasetTitle(ds)} source={ds.path}>
      {ds.empty ? (
        <Empty>{t().game.emptyFile}</Empty>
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
  const g = t().game
  const all = account.datasets.filter((d) => d.game === game)
  const chatFiles = all.filter(isChatFile)
  const datasets = all.filter((d) => !isChatFile(d))
  const withData = datasets.filter((d) => !d.empty)
  const empty = datasets.filter((d) => d.empty)

  return (
    <div className="enter">
      <PageHead
        title={gameName(game)}
        sub={`${g.withData(withData.length)}${empty.length ? g.emptyCount(empty.length) : ''}`}
      />

      {chatFiles.length > 0 && (
        <Card
          title={g.chatFiles}
          source={`${chatFiles[0].path.split('/').slice(0, -1).join('/')}/`}
          actions={<button className="button" type="button" onClick={() => go('chat')}>{g.openChat}</button>}
        >
          <span className="secondary">{g.chatFilesNote(formatNumber(chatFiles.length))}</span>
        </Card>
      )}

      {withData.map((d) => <DatasetSection key={d.key} ds={d} />)}

      {empty.length > 0 && (
        <Section title={g.noData}>
          <Card>
            <p className="secondary" style={{ margin: '0 0 12px' }}>{g.noDataNote}</p>
            <div className="sources" style={{ flexDirection: 'column' }}>
              {empty.map((d) => (
                <div key={d.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
                  <span>{datasetTitle(d)}</span>
                  <Source paths={d.path} />
                </div>
              ))}
            </div>
          </Card>
        </Section>
      )}

      {!all.length && <Empty>{g.noGameData(gameName(game))}</Empty>}
    </div>
  )
}
