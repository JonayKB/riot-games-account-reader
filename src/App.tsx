import { useEffect, useState, type ComponentType } from 'react'
import {
  Crosshair, FolderArchive, FolderTree, Gavel, Hexagon, Joystick, KeyRound, LayoutGrid, Layers,
  LifeBuoy, MessageSquare, Receipt, Smartphone, Swords, Upload, Folder, type LucideProps,
} from 'lucide-react'
import { buildAccount, GAME_NAMES, GAME_PAGES, type Account, type GameId } from './lib/model'
import { readExportZip } from './lib/zip'
import { formatNumber } from './lib/values'
import { Landing } from './views/Landing'
import { Overview } from './views/Overview'
import { Chat } from './views/Chat'
import { Activity } from './views/Activity'
import { Spending } from './views/Spending'
import { Conduct } from './views/Conduct'
import { Support } from './views/Support'
import { GamePage, isChatFile } from './views/GamePage'
import { Files } from './views/Files'

export type Route = 'overview' | 'chat' | 'activity' | 'spending' | 'conduct' | 'support' | 'files' | `game/${GameId}`

const GAME_ICONS: Record<GameId, ComponentType<LucideProps>> = {
  lol: Swords, tft: Hexagon, valorant: Crosshair, lor: Layers, wildrift: Smartphone, '2xko': Joystick,
  other: Folder, account: KeyRound, conduct: Gavel, support: LifeBuoy,
}

function readRoute(): Route {
  const r = window.location.hash.replace(/^#\/?/, '')
  return (r || 'overview') as Route
}

function NavItem({ route, current, go, icon: Icon, children, count, muted }: {
  route: Route; current: Route; go: (r: Route) => void; icon: ComponentType<LucideProps>; children: string; count?: number; muted?: boolean
}) {
  return (
    <button className={`nav-item ${muted ? 'is-empty' : ''}`} type="button" aria-current={current === route ? 'page' : undefined} onClick={() => go(route)}>
      <Icon size={16} strokeWidth={1.5} aria-hidden />
      <span>{children}</span>
      {count !== undefined && <span className="count">{formatNumber(count)}</span>}
    </button>
  )
}

export default function App() {
  const [account, setAccount] = useState<Account | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [route, setRoute] = useState<Route>(readRoute)

  useEffect(() => {
    const onHash = () => setRoute(readRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (r: Route) => {
    window.location.hash = `/${r}`
    window.scrollTo({ top: 0 })
  }

  async function open(file: File) {
    setLoading(true)
    setError(null)
    try {
      const files = await readExportZip(file)
      const json = [...files.values()].filter((f) => f.isJson).length
      if (!json) throw new Error('El zip no contiene archivos JSON. ¿Es el export de datos de Riot?')
      setAccount(buildAccount(files))
      go('overview')
    } catch (e) {
      setError(e instanceof Error && e.message.includes('JSON') ? e.message : 'No se pudo leer el archivo. Comprueba que es el zip que te envió Riot')
    } finally {
      setLoading(false)
    }
  }

  if (!account) return <Landing onFile={open} loading={loading} error={error} />

  const games = GAME_PAGES.map((g) => {
    const list = account.datasets.filter((d) => d.game === g && !isChatFile(d))
    const filled = list.filter((d) => !d.empty)
    const chatGames = account.chat.filter((c) => c.game === g).length
    const total = list.length + account.datasets.filter((d) => d.game === g && isChatFile(d)).length
    return { game: g, total, rows: filled.reduce((n, d) => n + (d.rows?.length ?? 1), 0) + chatGames }
  }).filter((g) => g.total > 0)

  const messages = account.chat.reduce((n, g) => n + g.messages.length, 0)
  const gameRoute = route.startsWith('game/') ? (route.slice(5) as GameId) : null

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark"><FolderArchive size={13} strokeWidth={2} /></span>
          <span className="brand-name">Account Reader</span>
        </div>
        <div className="who">
          <div className="who-id">{account.riotId || 'Cuenta sin Riot ID'}</div>
          <div className="who-meta">{[account.platform, `${formatNumber(account.files.size)} archivos`].filter(Boolean).join(' · ')}</div>
        </div>

        <div className="nav-label">Cuenta</div>
        <nav className="nav">
          <NavItem route="overview" current={route} go={go} icon={LayoutGrid}>Resumen</NavItem>
          <NavItem route="chat" current={route} go={go} icon={MessageSquare} count={messages}>Chat</NavItem>
          <NavItem route="activity" current={route} go={go} icon={KeyRound} count={account.logins.length}>Cuenta y actividad</NavItem>
          <NavItem route="spending" current={route} go={go} icon={Receipt} count={account.payments.length}>Compras y pagos</NavItem>
          <NavItem route="conduct" current={route} go={go} icon={Gavel} count={account.penalties.length}>Conducta</NavItem>
          <NavItem route="support" current={route} go={go} icon={LifeBuoy} count={account.tickets.length}>Soporte</NavItem>
        </nav>

        {games.length > 0 && (
          <>
            <div className="nav-label">Juegos</div>
            <nav className="nav">
              {games.map((g) => (
                <NavItem key={g.game} route={`game/${g.game}`} current={route} go={go} icon={GAME_ICONS[g.game]} count={g.rows} muted={g.rows === 0}>
                  {GAME_NAMES[g.game]}
                </NavItem>
              ))}
            </nav>
          </>
        )}

        <div className="nav-label">Datos</div>
        <nav className="nav">
          <NavItem route="files" current={route} go={go} icon={FolderTree} count={account.files.size}>Archivos</NavItem>
        </nav>

        <div className="sidebar-foot">
          <button className="text-button" type="button" onClick={() => { setAccount(null); window.location.hash = '' }}>
            <Upload size={16} strokeWidth={1.5} aria-hidden />
            Abrir otro zip
          </button>
          <p className="fineprint" style={{ margin: 0 }}>Se procesa en tu navegador. Proyecto independiente, sin relación con Riot Games</p>
        </div>
      </aside>

      <main className="main" key={route}>
        {route === 'overview' && <Overview account={account} go={go} />}
        {route === 'chat' && <Chat account={account} />}
        {route === 'activity' && <Activity account={account} />}
        {route === 'spending' && <Spending account={account} />}
        {route === 'conduct' && <Conduct account={account} />}
        {route === 'support' && <Support account={account} />}
        {route === 'files' && <Files account={account} />}
        {gameRoute && <GamePage account={account} game={gameRoute} go={go} />}
      </main>
    </div>
  )
}
