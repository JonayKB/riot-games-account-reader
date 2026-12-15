import type { ComponentType, ReactNode } from 'react'
import {
  Crosshair, FolderArchive, FolderTree, Gavel, Hexagon, Joystick, KeyRound, LayoutGrid, Layers,
  Clapperboard, LifeBuoy, MessageSquare, Receipt, Smartphone, Swords, Upload, Folder, type LucideProps,
} from 'lucide-react'
import { gameName, GAME_PAGES, type Account, type GameId } from './lib/model'
import { formatNumber } from './lib/values'
import { t } from './i18n'
import { Overview } from './views/Overview'
import { Chat } from './views/Chat'
import { Activity } from './views/Activity'
import { Spending } from './views/Spending'
import { Conduct } from './views/Conduct'
import { Support } from './views/Support'
import { GamePage, isChatFile } from './views/GamePage'
import { Files } from './views/Files'
import { Wrapped } from './views/Wrapped'
import type { Route } from './App'

const GAME_ICONS: Record<GameId, ComponentType<LucideProps>> = {
  lol: Swords, tft: Hexagon, valorant: Crosshair, lor: Layers, wildrift: Smartphone, '2xko': Joystick,
  other: Folder, account: KeyRound, conduct: Gavel, support: LifeBuoy,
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

/** Everything after a zip is open. Loaded on demand so the landing page stays small. */
export default function Dashboard({ account, route, go, languageSelect, legalFooter, onClose }: {
  account: Account
  route: Route
  go: (r: Route) => void
  languageSelect: ReactNode
  legalFooter: ReactNode
  onClose: () => void
}) {
  const m = t()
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
          <button className="text-button" type="button" onClick={onClose}>
            <Upload size={16} strokeWidth={1.5} aria-hidden />
            {n.openAnother}
          </button>
          <p className="fineprint" style={{ margin: 0 }}>{n.footer}</p>
          {legalFooter}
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
  )
}
