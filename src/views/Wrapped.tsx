import { useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ImagePlus, Play } from 'lucide-react'
import type { Account } from '../lib/model'
import { t } from '../i18n'
import { allStories } from '../wrapped/slides'
import { StoryPlayer } from '../wrapped/StoryPlayer'
import { Avatar, useAvatar } from '../wrapped/avatar'
import { Empty, PageHead, Section } from '../components/ui'

export function Wrapped({ account }: { account: Account }) {
  const w = t().wrapped
  const { general, games } = useMemo(() => allStories(account), [account])
  const [open, setOpen] = useState<string | null>(null)
  const { avatar, choose, remove } = useAvatar()
  const input = useRef<HTMLInputElement>(null)
  const stories = [general, ...games]
  const active = stories.find((s) => s.id === open) ?? null
  const who = account.riotId || t().overview.yourAccount
  const art = games.filter((g) => g.image)

  return (
    <div className="enter">
      <PageHead title={w.hubTitle} sub={w.hubSub} />

      <div className="wrapped-profile">
        <Avatar src={avatar} name={who} size={56} />
        <div className="wrapped-profile-text">
          <span className="wrapped-profile-name">{who}</span>
          <span className="fineprint">{w.photoNote}</span>
        </div>
        <div className="wrapped-profile-actions">
          <button className="button" type="button" onClick={() => input.current?.click()}>
            <ImagePlus size={16} strokeWidth={1.5} aria-hidden />
            {avatar ? w.changePhoto : w.addPhoto}
          </button>
          {avatar && (
            <button className="text-button" type="button" onClick={remove}>
              {w.removePhoto}
            </button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void choose(file)
            e.target.value = ''
          }}
        />
      </div>

      <button className="wrapped-hero" type="button" onClick={() => setOpen(general.id)}>
        {art.length > 0 && (
          <div className="wrapped-mosaic" style={{ gridTemplateColumns: `repeat(${art.length}, minmax(0, 1fr))` }} aria-label={w.accountArt}>
            {art.map((g) => (
              <span key={g.id} className="wrapped-mosaic-cell"><img src={g.image!} alt="" /></span>
            ))}
          </div>
        )}
        <div className="wrapped-hero-body">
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
        </div>
      </button>

      <Section title={w.byGame}>
        {games.length ? (
          <div className="wrapped-games">
            {games.map((g) => (
              <button key={g.id} className="wrapped-game" type="button" onClick={() => setOpen(g.id)}>
                <div className="wrapped-game-art">
                  {g.image && <div className="wrapped-game-img"><img src={g.image} alt="" loading="lazy" /></div>}
                  <Avatar src={avatar} name={who} size={40} />
                </div>
                <div className="wrapped-game-body">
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
                </div>
              </button>
            ))}
          </div>
        ) : (
          <Empty>{w.noGames}</Empty>
        )}
      </Section>

      {active &&
        createPortal(
          <StoryPlayer key={active.id} story={active} who={who} avatar={avatar} games={games} onClose={() => setOpen(null)} onPick={(id) => setOpen(id)} />,
          document.body,
        )}
    </div>
  )
}
