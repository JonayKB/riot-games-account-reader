import { useEffect, useState, type ComponentType } from 'react'
import { flushSync } from 'react-dom'
import {
  Crosshair, FolderArchive, FolderTree, Gavel, Hexagon, Joystick, KeyRound, LayoutGrid, Layers,
  Clapperboard, LifeBuoy, MessageSquare, Receipt, Smartphone, Swords, Upload, Folder, type LucideProps,
} from 'lucide-react'
import { buildAccount, gameName, GAME_PAGES, type Account, type GameId } from './lib/model'
import { readExportZip } from './lib/zip'
import { formatNumber } from './lib/values'
import { detectLanguage, setLanguage, t, type Lang } from './i18n'
import type { LegalDoc } from './legal/content'
import { LegalPage } from './legal/LegalPage'
import { LanguageSelect } from './components/LanguageSelect'
import { LegalFooter } from './components/LegalFooter'
import { UnofficialCopy } from './components/UnofficialCopy'
import { Landing } from './views/Landing'
import { Overview } from './views/Overview'
import { Chat } from './views/Chat'
import { Activity } from './views/Activity'
import { Spending } from './views/Spending'
import { Conduct } from './views/Conduct'
import { Support } from './views/Support'
import { GamePage, isChatFile } from './views/GamePage'
import { Files } from './views/Files'
import { Wrapped } from './views/Wrapped'
import { reducedMotion } from './components/CountUp'

export type Route =
  | 'overview' | 'wrapped' | 'chat' | 'activity' | 'spending' | 'conduct' | 'support' | 'files'
  | `game/${GameId}` | `legal/${LegalDoc}`

const GAME_ICONS: Record<GameId, ComponentType<LucideProps>> = {
  lol: Swords, tft: Hexagon, valorant: Crosshair, lor: Layers, wildrift: Smartphone, '2xko': Joystick,
  other: Folder, account: KeyRound, conduct: Gavel, support: LifeBuoy,
}

const initialLang = detectLanguage()
setLanguage(initialLang)

function readRoute(): Route {
  const r = window.location.hash.replace(/^#\/?/, '')
  return (r || 'overview') as Route
}

function NavItem({ route, current, go, icon: Icon, children, count, muted, featured }: {
  route: Route; current: Route; go: (r: Route) => void; icon: ComponentType<LucideProps>; children: string; count?: number; muted?: boolean; featured?: boolean
}) {
  return (
    <button className={`nav-item ${muted ? 'is-empty' : ''} ${featured ? 'is-featured' : ''}`} type="button" aria-current={current === route ? 'page' : undefined} onClick={() => go(route)}>
      <Icon size={16} strokeWidth={1.5} aria-hidden />
      <span>{children}</span>
      {count !== undefined && <span className="count">{formatNumber(count)}</span>}
    </button>
  )
}

export default function App() {
  const [account, setAccount] = useState<Account | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<'noJson' | 'unreadable' | null>(null)
  const [route, setRoute] = useState<Route>(readRoute)
  const [lang, setLang] = useState<Lang>(initialLang)
  const [lastRoute, setLastRoute] = useState<Route>('overview')

  useEffect(() => {
    const onHash = () => setRoute(readRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (r: Route) => {
    if (!route.startsWith('legal/')) setLastRoute(route)
    const apply = () => {
      flushSync(() => setRoute(r))
      window.location.hash = `/${r}`
      window.scrollTo({ top: 0 })
    }
    // Cross-fade between pages where the browser supports it; the new page then runs its own entrance.
    if (r !== route && document.startViewTransition && !reducedMotion()) document.startViewTransition(apply)
    else apply()
  }

  function changeLang(l: Lang) {
    setLanguage(l, true)
    setLang(l)
  }

  async function open(file: File) {
    setLoading(true)
    setError(null)
    try {
      const files = await readExportZip(file)
      if (![...files.values()].some((f) => f.isJson)) {
        setError('noJson')
        return
      }
      setAccount(buildAccount(files))
      go('overview')
    } catch {
      setError('unreadable')
    } finally {
      setLoading(false)
    }
  }

  const m = t()
  const languageSelect = <LanguageSelect lang={lang} onChange={changeLang} />
  const openLegal = (d: LegalDoc) => go(`legal/${d}`)

  if (route.startsWith('legal/')) {
    return (
      <div key={lang}>
        <UnofficialCopy />
        <div className="landing-top">{languageSelect}</div>
        <LegalPage
          doc={route.slice(6) as LegalDoc}
          lang={lang}
          onNavigate={openLegal}
          onBack={() => go(account ? lastRoute : 'overview')}
        />
      </div>
    )
  }

  if (!account) {
    return (
      <div key={lang}>
        <UnofficialCopy />
        <Landing
          onFile={open}
          loading={loading}
          error={error ? m.landing[error] : null}
          topRight={languageSelect}
          footer={<LegalFooter lang={lang} onOpen={openLegal} />}
        />
      </div>
    )
  }

  const games = GAME_PAGES.map((g) => {
    const list = account.datasets.filter((d) => d.game === g && !isChatFile(d))
    const filled = list.filter((d) => !d.empty)
    const chatGames = account.chat.filter((c) => c.game === g).length
    const total = list.length + account.datasets.filter((d) => d.game === g && isChatFile(d)).length
    return { game: g, total, rows: filled.reduce((n, d) => n + (d.rows?.length ?? 1), 0) + chatGames }
  }).filter((g) => g.total > 0)

  const messages = account.chat.reduce((n, g) => n + g.messages.length, 0)
  const gameRoute = route.startsWith('game/') ? (route.slice(5) as GameId) : null
  const n = m.nav

  return (
    <div key={lang}>
      <UnofficialCopy />
      <div className="shell">
        <aside className="sidebar">
          <div className="brand">
            <span className="brand-mark"><FolderArchive size={13} strokeWidth={2} /></span>
            <span className="brand-name">Account Reader</span>
          </div>
          <div className="who">
            <div className="who-id">{account.riotId || n.noRiotId}</div>
            <div className="who-meta">{[account.platform, n.fileCount(formatNumber(account.files.size))].filter(Boolean).join(' · ')}</div>
          </div>

          <div className="nav-label">{n.account}</div>
          <nav className="nav">
            <NavItem route="overview" current={route} go={go} icon={LayoutGrid}>{n.overview}</NavItem>
            <NavItem route="wrapped" current={route} go={go} icon={Clapperboard} featured>{m.wrapped.nav}</NavItem>
            <NavItem route="chat" current={route} go={go} icon={MessageSquare} count={messages}>{n.chat}</NavItem>
            <NavItem route="activity" current={route} go={go} icon={KeyRound} count={account.logins.length}>{n.activity}</NavItem>
            <NavItem route="spending" current={route} go={go} icon={Receipt} count={account.payments.length}>{n.spending}</NavItem>
            <NavItem route="conduct" current={route} go={go} icon={Gavel} count={account.penalties.length}>{n.conduct}</NavItem>
            <NavItem route="support" current={route} go={go} icon={LifeBuoy} count={account.tickets.length}>{n.support}</NavItem>
          </nav>

          {games.length > 0 && (
            <>
              <div className="nav-label">{n.games}</div>
              <nav className="nav">
                {games.map((g) => (
                  <NavItem key={g.game} route={`game/${g.game}`} current={route} go={go} icon={GAME_ICONS[g.game]} count={g.rows} muted={g.rows === 0}>
                    {gameName(g.game)}
                  </NavItem>
                ))}
              </nav>
            </>
          )}

          <div className="nav-label">{n.data}</div>
          <nav className="nav">
            <NavItem route="files" current={route} go={go} icon={FolderTree} count={account.files.size}>{n.files}</NavItem>
          </nav>

          <div className="sidebar-foot">
            {languageSelect}
            <button className="text-button" type="button" onClick={() => { setAccount(null); window.location.hash = '' }}>
              <Upload size={16} strokeWidth={1.5} aria-hidden />
              {n.openAnother}
            </button>
            <p className="fineprint" style={{ margin: 0 }}>{n.footer}</p>
            <LegalFooter lang={lang} onOpen={openLegal} compact />
          </div>
        </aside>

        <main className="main" key={route}>
          {route === 'overview' && <Overview account={account} go={go} />}
          {route === 'wrapped' && <Wrapped account={account} />}
          {route === 'chat' && <Chat account={account} />}
          {route === 'activity' && <Activity account={account} />}
          {route === 'spending' && <Spending account={account} />}
          {route === 'conduct' && <Conduct account={account} />}
          {route === 'support' && <Support account={account} />}
          {route === 'files' && <Files account={account} />}
          {gameRoute && <GamePage account={account} game={gameRoute} go={go} />}
        </main>
      </div>
    </div>
  )
}
