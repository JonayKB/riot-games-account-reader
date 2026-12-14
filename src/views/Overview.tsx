import { useMemo } from 'react'
import type { Account, GameId } from '../lib/model'
import { GAME_NAMES } from '../lib/model'
import { label } from '../lib/labels'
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
  const loginBars = useMemo(
    () => monthlyBars(account.logins.map((r) => ({ date: parseDate(r.event_time_utc ?? r.timestamp ?? r.date) }))),
    [account.logins],
  )

  const spend = totalsByCurrency(account)
  const messages = account.chat.reduce((n, g) => n + g.messages.length, 0)
  const chatGames = account.chat.filter((g) => g.messages.length).length
  const matches = account.matches.reduce((n, m) => n + m.total, 0)
  const activePenalties = account.penalties.filter((p) => str(p.status) === 'ACTIVE').length

  const mainCurrency = spend[0]?.[0] ?? 'EUR'
  const perGame = useMemo(() => {
    const totals = new Map<GameId, number>()
    for (const p of account.payments) if (p.currency === mainCurrency) totals.set(p.game, (totals.get(p.game) ?? 0) + p.amount)
    return [...totals].sort((a, b) => b[1] - a[1])
  }, [account.payments, mainCurrency])

  const loginSource = account.datasets.filter((d) => d.game === 'account' && /login/.test(d.name)).map((d) => d.path)
  const firstLogin = loginBars.length ? loginBars[0].label : null
  const files = account.files.size

  return (
    <div className="enter">
      <PageHead
        title={account.riotId || 'Tu cuenta'}
        sub={`Export de datos personales · ${formatNumber(files)} archivos${account.platform ? ` · ${account.platform}` : ''}`}
      />

      <div className="grid stats">
        <Stat
          label="Pagado con dinero real"
          value={spend.length ? formatMoney(spend[0][1], spend[0][0]) : '—'}
          note={spend.length ? `${account.payments.length} pagos${spend.length > 1 ? ` · también ${spend.slice(1).map(([c, v]) => formatMoney(v, c)).join(', ')}` : ''}` : 'Sin pagos en el export'}
        />
        <Stat label="Partidas registradas" value={formatNumber(matches)} note={account.matches.length ? account.matches.map((m) => GAME_NAMES[m.game]).join(', ') : 'Sin historial de partidas'} />
        <Stat label="Mensajes de chat" value={formatNumber(messages)} note={`En ${chatGames} de ${account.chat.length} partidas`} />
        <Stat
          label="Sanciones"
          value={formatNumber(account.penalties.length)}
          note={account.penalties.length ? (activePenalties ? `${activePenalties} activas` : 'Ninguna activa') : 'Historial limpio'}
        />
      </div>

      <div className="grid split" style={{ marginTop: 16 }}>
        {loginBars.length ? (
          <ChartCard
            title="Eventos de sesión por mes"
            source={loginSource}
            bars={loginBars}
            height={320}
            extra={<p className="secondary" style={{ margin: '-8px 0 16px' }}>{formatNumber(account.logins.length)} eventos desde {firstLogin}</p>}
          />
        ) : (
          <Card title="Eventos de sesión por mes"><Empty>Tu export no incluye historial de inicios de sesión</Empty></Card>
        )}
        <Card title="Pagado por juego" source={[...new Set(account.payments.map((p) => p.source))]}>
          {perGame.length ? (
            <RankList items={perGame.map(([g, n]) => ({ key: g, name: GAME_NAMES[g], value: n }))} format={(n) => formatMoney(n, mainCurrency)} />
          ) : (
            <Empty>Sin pagos con dinero real</Empty>
          )}
        </Card>
      </div>

      {account.matches.length > 0 && (
        <Section title="Partidas por juego">
          <div className="grid stats">
            {account.matches.map((m) => (
              <button key={m.source} className="card stat" style={{ textAlign: 'left' }} type="button" onClick={() => go(`game/${m.game}`)}>
                <span className="stat-label">{GAME_NAMES[m.game]}</span>
                <span className="stat-value">{formatNumber(m.total)}</span>
                <span className="stat-note">
                  {m.outcomes.slice(0, 3).map(([o, n]) => `${label(o)} ${formatNumber(n)}`).join(' · ')}
                </span>
                <span className="stat-note">
                  {formatDate(m.first)} – {formatDate(m.last)}
                  {m.hours !== null && ` · ${formatNumber(Math.round(m.hours))} h`}
                </span>
              </button>
            ))}
          </div>
        </Section>
      )}
    </div>
  )
}
