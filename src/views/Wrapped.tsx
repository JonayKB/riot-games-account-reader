import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Play } from 'lucide-react'
import type { Account } from '../lib/model'
import { t } from '../i18n'
import { allStories } from '../wrapped/slides'
import { StoryPlayer } from '../wrapped/StoryPlayer'
import { Empty, PageHead, Section } from '../components/ui'

export function Wrapped({ account }: { account: Account }) {
  const w = t().wrapped
  const { general, games } = useMemo(() => allStories(account), [account])
  const [open, setOpen] = useState<string | null>(null)
  const stories = [general, ...games]
  const active = stories.find((s) => s.id === open) ?? null
  const who = account.riotId || t().overview.yourAccount

  return (
    <div className="enter">
      <PageHead title={w.hubTitle} sub={w.hubSub} />

      <button className="wrapped-hero" type="button" onClick={() => setOpen(general.id)}>
        <div className="wrapped-hero-text">
          <span className="story-kicker">{w.cards(general.slides.length + 1)}</span>
          <span className="wrapped-hero-title">{w.general}</span>
          <span className="secondary">{w.generalNote}</span>
        </div>
        <div className="wrapped-hero-stats">
          {general.summary.slice(0, 4).map((item, i) => (
            <div key={item.label} className={`wrapped-mini ${i === 0 ? 'lead' : ''}`}>
              <span className="wrapped-mini-value">{item.value}</span>
              <span className="wrapped-mini-label">{item.label}</span>
            </div>
          ))}
        </div>
        <span className="button primary wrapped-play">
          <Play size={16} strokeWidth={1.5} aria-hidden />
          {w.play}
        </span>
      </button>

      <Section title={w.byGame}>
        {games.length ? (
          <div className="wrapped-games">
            {games.map((g) => (
              <button key={g.id} className="wrapped-game" type="button" onClick={() => setOpen(g.id)}>
                <div className="wrapped-game-head">
                  <span className="wrapped-game-name">{g.name}</span>
                  <span className="muted mono" style={{ fontSize: 12 }}>{w.cards(g.slides.length + 1)}</span>
                </div>
                <div className="wrapped-game-stats">
                  {g.summary.slice(0, 2).map((item) => (
                    <div key={item.label}>
                      <div className="wrapped-mini-value">{item.value}</div>
                      <div className="wrapped-mini-label">{item.label}</div>
                    </div>
                  ))}
                </div>
                <span className="wrapped-game-play"><Play size={14} strokeWidth={1.5} aria-hidden /> {w.play}</span>
              </button>
            ))}
          </div>
        ) : (
          <Empty>{w.noGames}</Empty>
        )}
      </Section>

      {active &&
        createPortal(
          <StoryPlayer key={active.id} story={active} who={who} games={games} onClose={() => setOpen(null)} onPick={(id) => setOpen(id)} />,
          document.body,
        )}
    </div>
  )
}
