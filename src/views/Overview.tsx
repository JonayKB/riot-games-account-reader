import { useMemo } from 'react'
import { Play } from 'lucide-react'
import { allStories } from '../wrapped/slides'
import type { Account, GameId } from '../lib/model'
import { gameName } from '../lib/model'
import { label, t } from '../i18n'
import { monthlyBars } from '../lib/series'
import { formatDate, formatMoney, formatNumber, parseDate, str } from '../lib/values'
import { ChartCard } from '../components/ChartCard'
import { CountUp } from '../components/CountUp'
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

  const stories = useMemo(() => allStories(account), [account])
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

      <button className="wrapped-banner" type="button" onClick={() => go('wrapped')}>
        <div className="wrapped-banner-art" aria-hidden>
          {stories.games.filter((g) => g.image).map((g) => <img key={g.id} src={g.image!} alt="" />)}
        </div>
        <div className="wrapped-banner-body">
          <div className="wrapped-banner-text">
            <span className="story-kicker">{m.wrapped.nav}</span>
            <span className="wrapped-banner-title">{m.wrapped.bannerTitle}</span>
            <span className="secondary">{stories.general.summary.slice(0, 3).map((x) => `${x.value} ${x.label.toLowerCase()}`).join(' · ')}</span>
          </div>
          <span className="button primary wrapped-banner-cta">
            <Play size={16} strokeWidth={1.5} aria-hidden />
            {m.wrapped.bannerCta}
          </span>
        </div>
      </button>

      <div className="grid stats">
        <Stat
          label={o.paid}
          value={spend.length ? <CountUp value={spend[0][1]} format={(n) => formatMoney(n, spend[0][0])} /> : '—'}
          note={spend.length ? `${o.payments(account.payments.length)}${spend.length > 1 ? o.alsoPaid(spend.slice(1).map(([c, v]) => formatMoney(v, c)).join(', ')) : ''}` : o.noPayments}
        />
        <Stat label={o.matches} value={<CountUp value={matches} format={(n) => formatNumber(Math.round(n))} />} note={account.matches.length ? account.matches.map((x) => gameName(x.game)).join(', ') : o.noMatches} />
        <Stat label={o.messages} value={<CountUp value={messages} format={(n) => formatNumber(Math.round(n))} />} note={o.inGames(chatGames, account.chat.length)} />
        <Stat
          label={o.penalties}
          value={<CountUp value={account.penalties.length} format={(n) => formatNumber(Math.round(n))} />}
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
          <button className="wrapped-banner" type="button" onClick={() => go('wrapped')}>
        <div className="wrapped-banner-art" aria-hidden>
          {stories.games.filter((g) => g.image).map((g) => <img key={g.id} src={g.image!} alt="" />)}
        </div>
        <div className="wrapped-banner-body">
          <div className="wrapped-banner-text">
            <span className="story-kicker">{m.wrapped.nav}</span>
            <span className="wrapped-banner-title">{m.wrapped.bannerTitle}</span>
            <span className="secondary">{stories.general.summary.slice(0, 3).map((x) => `${x.value} ${x.label.toLowerCase()}`).join(' · ')}</span>
          </div>
          <span className="button primary wrapped-banner-cta">
            <Play size={16} strokeWidth={1.5} aria-hidden />
            {m.wrapped.bannerCta}
          </span>
        </div>
      </button>

      <div className="grid stats">
            {account.matches.map((x) => (
              <button key={x.source} className="card stat" style={{ textAlign: 'left' }} type="button" onClick={() => go(`game/${x.game}`)}>
                <span className="stat-label">{gameName(x.game)}</span>
                <span className="stat-value"><CountUp value={x.total} format={(n) => formatNumber(Math.round(n))} /></span>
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
