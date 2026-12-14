import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { Account, ChatGame, ChatMessage } from '../lib/model'
import { gameName } from '../lib/model'
import { label, t } from '../i18n'
import { dateFormat, formatDate, formatNumber } from '../lib/values'
import { Card, Empty, Highlight, PageHead, Source } from '../components/ui'

const PHASE_ORDER = ['pre_game', 'in_game', 'post_game']

function Transcript({ game, me, query }: { game: ChatGame; me: string; query: string }) {
  const c = t().chat
  const timeFmt = dateFormat({ hour: '2-digit', minute: '2-digit', second: '2-digit' })
  const phases = useMemo(() => {
    const groups = new Map<string, ChatMessage[]>()
    for (const m of game.messages) groups.set(m.phase, [...(groups.get(m.phase) ?? []), m])
    return [...groups].sort((a, b) => {
      const ia = PHASE_ORDER.indexOf(a[0])
      const ib = PHASE_ORDER.indexOf(b[0])
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
    })
  }, [game])

  return (
    <div className="card transcript">
      <div className="transcript-head">
        <div style={{ minWidth: 0 }}>
          <h2 className="card-title">{c.match(game.gameId)}</h2>
          <Source paths={game.source} />
        </div>
        <div className="secondary num" style={{ textAlign: 'right' }}>
          {formatDate(game.date)}
          {game.platform && <div className="muted mono" style={{ fontSize: 12 }}>{game.platform} · {gameName(game.game)}</div>}
        </div>
      </div>
      {game.messages.length === 0 ? (
        <div style={{ padding: 20 }}><Empty>{c.silent}</Empty></div>
      ) : (
        phases.map(([phase, messages]) => (
          <div key={phase}>
            <div className="phase">{phase ? label(phase) : c.messagesFallback}</div>
            <div className="msgs">
              {messages.map((m, i) => (
                <div className="msg" key={i}>
                  <span className="msg-time">{m.time ? timeFmt.format(m.time) : '—'}</span>
                  <span className={`msg-channel ${m.channel === 'ALL' ? 'all' : ''}`}>{label(m.channel)}</span>
                  <span className="msg-text">
                    {m.author && m.author !== me && <span className="msg-author">{m.author}</span>}
                    <Highlight text={m.text} query={query} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  )
}

export function Chat({ account }: { account: Account }) {
  const c = t().chat
  const [hideEmpty, setHideEmpty] = useState(true)
  const [query, setQuery] = useState('')
  const [gameFilter, setGameFilter] = useState('')
  const gameIds = [...new Set(account.chat.map((g) => g.game))]
  const games = gameFilter ? account.chat.filter((g) => g.game === gameFilter) : account.chat
  const list = hideEmpty ? games.filter((g) => g.messages.length) : games
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = games.find((g) => g.gameId === selectedId) ?? list[0] ?? null

  const q = query.trim()
  const hits = useMemo(() => {
    if (!q) return []
    const lower = q.toLowerCase()
    return games.flatMap((g) => g.messages.filter((m) => m.text.toLowerCase().includes(lower)).map((m) => ({ game: g, m })))
  }, [games, q])

  const total = games.reduce((n, g) => n + g.messages.length, 0)
  const channels = useMemo(() => {
    const c = new Map<string, number>()
    for (const g of games) for (const m of g.messages) c.set(m.channel, (c.get(m.channel) ?? 0) + 1)
    return [...c].sort((a, b) => b[1] - a[1])
  }, [games])

  if (!account.chat.length) {
    return (
      <div className="enter">
        <PageHead title={c.title} />
        <Empty>{c.none}</Empty>
      </div>
    )
  }

  return (
    <div className="enter">
      <PageHead
        title={c.title}
        sub={c.sub(formatNumber(total), games.length, gameIds.length > 1 ? gameIds.map(gameName).join(c.and) : '')}
        actions={
          <div className="secondary mono" style={{ fontSize: 12, textAlign: 'right' }}>
            {channels.map(([ch, n]) => <div key={ch}>{label(ch)} {formatNumber(n)}</div>)}
          </div>
        }
      />
      <div className="chat">
        <Card className="chat-list">
          <div className="toolbar" style={{ padding: 4 }}>
            <label className="search" style={{ maxWidth: 'none' }}>
              <Search size={16} strokeWidth={1.5} aria-hidden />
              <input className="input" placeholder={c.searchMessages} value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
            {gameIds.length > 1 && (
              <select className="select" value={gameFilter} onChange={(e) => setGameFilter(e.target.value)} aria-label={c.filterGame}>
                <option value="">{c.all}</option>
                {gameIds.map((g) => <option key={g} value={g}>{gameName(g)}</option>)}
              </select>
            )}
          </div>
          {!q && (
            <label className="fineprint" style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '0 8px 8px' }}>
              <input type="checkbox" checked={hideEmpty} onChange={(e) => setHideEmpty(e.target.checked)} />
              {c.hideEmpty(games.length - games.filter((g) => g.messages.length).length)}
            </label>
          )}
          <div className="chat-list-items">
            {q ? (
              hits.length ? (
                hits.map(({ game, m }, i) => (
                  <button key={i} className="hit" type="button" onClick={() => setSelectedId(game.gameId)} aria-current={selected?.gameId === game.gameId}>
                    <span className="muted mono" style={{ fontSize: 12 }}>{formatDate(game.date)}</span>
                    <span style={{ overflowWrap: 'anywhere' }}><Highlight text={m.text} query={q} /></span>
                  </button>
                ))
              ) : (
                <p className="muted" style={{ padding: 8 }}>{c.noHits(q)}</p>
              )
            ) : (
              list.map((g) => (
                <button key={g.source + g.gameId} className="chat-item" type="button" onClick={() => setSelectedId(g.gameId)} aria-current={selected?.gameId === g.gameId}>
                  <span className="when num">{formatDate(g.date)}{gameIds.length > 1 && <span className="muted mono" style={{ fontSize: 12, fontWeight: 400, marginLeft: 8 }}>{g.game.toUpperCase()}</span>}</span>
                  <span className="muted mono" style={{ fontSize: 12 }}>{g.messages.length}</span>
                  <span className="preview">{g.messages[0]?.text ?? c.noMessages}</span>
                </button>
              ))
            )}
          </div>
        </Card>
        {selected ? <Transcript game={selected} me={account.riotId} query={q} /> : <Empty>{c.pick}</Empty>}
      </div>
    </div>
  )
}
