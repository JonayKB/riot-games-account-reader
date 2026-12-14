import { useMemo } from 'react'
import type { Account, GameId } from '../lib/model'
import { gameName } from '../lib/model'
import { label, t } from '../i18n'
import { monthlyBars } from '../lib/series'
import { formatDate, formatMoney, formatNumber, parseDate, str } from '../lib/values'
import { ChartCard } from '../components/ChartCard'
import { Card, Empty, PageHead, RankList, Section, Stat } from '../components/ui'
import type { Route } from '../App'

export function totalsByCurrency(account: Account) {
  const totals = new Map<string, number>()
  for (const p of account.payments) totals.set(p.currency, (totals.get(p.currency) ?? 0) + p.amount)
  return [...totals].sort((a, b) => b[1] - a[1])
}

export function Overview({ account, go }: { account: Account; go: (r: Route) => void }) {
  const m = t()
  const o = m.overview
  const loginBars = useMemo(
    () => monthlyBars(account.logins.map((r) => ({ date: parseDate(r.event_time_utc ?? r.timestamp ?? r.date) }))),
    [account.logins],
  )

  const spend = totalsByCurrency(account)
  const messages = account.chat.reduce((n, g) => n + g.messages.length, 0)
  const chatGames = account.chat.filter((g) => g.messages.length).length
  const matches = account.matches.reduce((n, x) => n + x.total, 0)
  const activePenalties = account.penalties.filter((p) => str(p.status) === 'ACTIVE').length

  const mainCurrency = spend[0]?.[0] ?? 'EUR'
  const perGame = useMemo(() => {
    const totals = new Map<GameId, number>()
    for (const p of account.payments) if (p.currency === mainCurrency) totals.set(p.game, (totals.get(p.game) ?? 0) + p.amount)
    return [...totals].sort((a, b) => b[1] - a[1])
  }, [account.payments, mainCurrency])

  const loginSource = account.datasets.filter((d) => d.game === 'account' && /login/.test(d.name)).map((d) => d.path)
  const firstLogin = loginBars.length ? loginBars[0].label : ''

  return (
    <div className="enter">
      <PageHead
        title={account.riotId || o.yourAccount}
        sub={`${o.sub(formatNumber(account.files.size))}${account.platform ? ` · ${account.platform}` : ''}`}
      />

      <div className="grid stats">
        <Stat
          label={o.paid}
          value={spend.length ? formatMoney(spend[0][1], spend[0][0]) : '—'}
          note={spend.length ? `${o.payments(account.payments.length)}${spend.length > 1 ? o.alsoPaid(spend.slice(1).map(([c, v]) => formatMoney(v, c)).join(', ')) : ''}` : o.noPayments}
        />
        <Stat label={o.matches} value={formatNumber(matches)} note={account.matches.length ? account.matches.map((x) => gameName(x.game)).join(', ') : o.noMatches} />
        <Stat label={o.messages} value={formatNumber(messages)} note={o.inGames(chatGames, account.chat.length)} />
        <Stat
          label={o.penalties}
          value={formatNumber(account.penalties.length)}
          note={account.penalties.length ? (activePenalties ? o.active(activePenalties) : o.noneActive) : o.clean}
        />
      </div>

      <div className="grid split" style={{ marginTop: 16 }}>
        {loginBars.length ? (
          <ChartCard
            title={o.sessionsByMonth}
            source={loginSource}
            bars={loginBars}
            height={320}
            extra={<p className="secondary" style={{ margin: '-8px 0 16px' }}>{o.eventsSince(formatNumber(account.logins.length), firstLogin)}</p>}
          />
        ) : (
          <Card title={o.sessionsByMonth}><Empty>{o.noLogins}</Empty></Card>
        )}
        <Card title={o.paidByGame} source={[...new Set(account.payments.map((p) => p.source))]}>
          {perGame.length ? (
            <RankList items={perGame.map(([g, n]) => ({ key: g, name: gameName(g), value: n }))} format={(n) => formatMoney(n, mainCurrency)} />
          ) : (
            <Empty>{o.noRealPayments}</Empty>
          )}
        </Card>
      </div>

      {account.matches.length > 0 && (
        <Section title={o.matchesByGame}>
          <div className="grid stats">
            {account.matches.map((x) => (
              <button key={x.source} className="card stat" style={{ textAlign: 'left' }} type="button" onClick={() => go(`game/${x.game}`)}>
                <span className="stat-label">{gameName(x.game)}</span>
                <span className="stat-value">{formatNumber(x.total)}</span>
                <span className="stat-note">
                  {x.outcomes.slice(0, 3).map(([out, n]) => `${label(out)} ${formatNumber(n)}`).join(' · ')}
                </span>
                <span className="stat-note">
                  {formatDate(x.first)} – {formatDate(x.last)}
                  {x.hours !== null && ` · ${m.common.hours(formatNumber(Math.round(x.hours)))}`}
                </span>
              </button>
            ))}
          </div>
        </Section>
      )}
    </div>
  )
}
