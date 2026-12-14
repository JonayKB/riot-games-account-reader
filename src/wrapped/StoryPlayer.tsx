import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, Pause, Play, RotateCcw, X } from 'lucide-react'
import { t } from '../i18n'
import type { Slide, Story, Visual } from './slides'
import { renderShareImage } from './shareImage'
import { Gallery, ValorantGallery } from './Gallery'
import { Avatar } from './avatar'

const SLIDE_MS = 7000
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function CountUp({ value, format }: { value: number; format: (n: number) => string }) {
  const [shown, setShown] = useState(reducedMotion() ? value : 0)
  useEffect(() => {
    if (reducedMotion()) return setShown(value)
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 1100)
      setShown(value * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <>{format(shown)}</>
}

function Bars({ values, highlight, labels }: { values: number[]; highlight: number; labels?: (i: number) => string | null }) {
  const max = Math.max(1, ...values)
  return (
    <div className="sv-bars" style={{ gridTemplateColumns: `repeat(${values.length}, minmax(0, 1fr))` }}>
      {values.map((v, i) => (
        <div key={i} className="sv-bar-slot">
          <div
            className={`sv-bar ${i === highlight ? 'is-peak' : ''}`}
            style={{ height: `${Math.max(v > 0 ? 2 : 0, (v / max) * 100)}%`, animationDelay: `${Math.min(i * 12, 600)}ms` }}
          />
          {labels && labels(i) !== null && <span className="sv-tick">{labels(i)}</span>}
        </div>
      ))}
    </div>
  )
}

function VisualView({ visual }: { visual: Visual }) {
  switch (visual.kind) {
    case 'hours':
      return <Bars values={visual.values} highlight={visual.highlight} labels={(i) => (i % 6 === 0 ? `${String(i).padStart(2, '0')}h` : null)} />
    case 'months': {
      const values = visual.values.map((v) => v.value)
      const peak = values.indexOf(Math.max(...values))
      return <Bars values={values} highlight={peak} />
    }
    case 'list': {
      const max = Math.max(1, ...visual.items.map((i) => i.value))
      return (
        <div className="sv-list">
          {visual.items.map((item, i) => (
            <div key={item.name} className={`sv-list-row ${i === 0 ? 'lead' : ''}`} style={{ animationDelay: `${i * 60}ms` }}>
              <span className="sv-list-name">{item.name}</span>
              <span className="sv-list-value">{item.display}</span>
              <div className="sv-track"><div className="sv-fill" style={{ width: `${(item.value / max) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      )
    }
    case 'versus': {
      const max = Math.max(1, visual.left.value, visual.right.value)
      return (
        <div className="sv-versus">
          {[visual.left, visual.right].map((side, i) => (
            <div key={side.label} className={`sv-side ${i === 0 ? 'lead' : ''}`}>
              <span className="sv-side-label">{side.label}</span>
              <span className="sv-side-value">{new Intl.NumberFormat().format(side.value)}</span>
              <div className="sv-track"><div className="sv-fill" style={{ width: `${(side.value / max) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      )
    }
    case 'vgallery':
      return <ValorantGallery items={visual.items} />
    case 'bars':
      return <Bars values={visual.values} highlight={visual.highlight} labels={(i) => visual.labels[i]} />
    case 'timeline':
      return (
        <ol className="sv-timeline">
          {visual.items.map((item, i) => (
            <li key={i} className={item.lead ? 'lead' : ''} style={{ animationDelay: `${i * 60}ms` }}>
              <span className="sv-timeline-date">{item.date}</span>
              <span className="sv-timeline-text">{item.text}</span>
              {item.note && <span className="sv-timeline-note">{item.note}</span>}
            </li>
          ))}
        </ol>
      )
    case 'gallery':
      return <Gallery items={visual.items} giftLabel={visual.giftLabel} />
    case 'quote':
      return (
        <figure className="sv-quote">
          <blockquote>“{visual.text}”</blockquote>
          <figcaption>{visual.note}</figcaption>
        </figure>
      )
  }
}

function SlideView({ slide }: { slide: Slide }) {
  return (
    <div className="story-slide" key={slide.id}>
      <span className="story-kicker">{slide.kicker}</span>
      <div className={`story-big ${'text' in slide.big && slide.big.text.length > 10 ? 'long' : ''}`}>{'text' in slide.big ? slide.big.text : <CountUp value={slide.big.value} format={slide.big.format} />}</div>
      <h2 className="story-title">{slide.title}</h2>
      {slide.caption && <p className="story-caption">{slide.caption}</p>}
      {slide.extra && <p className="story-caption muted">{slide.extra}</p>}
      {slide.visual && <div className="story-visual"><VisualView visual={slide.visual} /></div>}
    </div>
  )
}

export function StoryPlayer({ story, who, avatar, games, onClose, onPick }: {
  story: Story
  who: string
  avatar: string | null
  /** Shown on the last card of the general story. */
  games: Story[]
  onClose: () => void
  onPick: (id: string) => void
}) {
  const w = t().wrapped
  const total = story.slides.length + 1 // + summary
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [saving, setSaving] = useState(false)
  const last = useRef(performance.now())
  const isSummary = index === story.slides.length

  const elapsedRef = useRef(0)

  const go = useCallback((i: number) => {
    setIndex(Math.max(0, Math.min(total - 1, i)))
    elapsedRef.current = 0
    setElapsed(0)
  }, [total])


  // Auto-advance timer
  useEffect(() => {
    if (paused || isSummary) return
    let raf = 0
    last.current = performance.now()
    const tick = (now: number) => {
      const dt = now - last.current
      last.current = now
      elapsedRef.current += dt
      if (elapsedRef.current >= SLIDE_MS) {
        elapsedRef.current = 0
        setElapsed(0)
        setIndex((i) => Math.min(total - 1, i + 1))
        return
      }
      setElapsed(elapsedRef.current)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [paused, isSummary, index, total])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight') go(index + 1)
      else if (e.key === 'ArrowLeft') go(index - 1)
      else if (e.key === ' ') {
        e.preventDefault()
        setPaused((p) => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [go, index, onClose])

  async function download() {
    setSaving(true)
    try {
      const blob = await renderShareImage(story, who, avatar)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `wrapped-${story.id}.png`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="story" role="dialog" aria-modal="true" aria-label={`${w.nav} · ${story.name}`}>
      {story.image && <div className="story-bg" style={{ backgroundImage: `url(${story.image})` }} aria-hidden />}
      <div className="story-top">
        <div className="story-progress" aria-hidden>
          {Array.from({ length: total }, (_, i) => (
            <div key={i} className="story-seg">
              <div className="story-seg-fill" style={{ width: i < index ? '100%' : i === index ? `${isSummary ? 100 : (elapsed / SLIDE_MS) * 100}%` : '0%' }} />
            </div>
          ))}
        </div>
        <div className="story-head">
          <span className="story-name">
            <Avatar src={avatar} name={who} size={24} />
            {w.nav} · {story.name}
          </span>
          <div className="story-controls">
            {!isSummary && (
              <button className="icon-button" type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? w.resume : w.pause}>
                {paused ? <Play size={18} strokeWidth={1.5} /> : <Pause size={18} strokeWidth={1.5} />}
              </button>
            )}
            <button className="icon-button" type="button" onClick={onClose} aria-label={w.close}>
              <X size={18} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>

      <div className="story-stage">
        {!isSummary ? (
          <>
            <SlideView key={story.slides[index].id} slide={story.slides[index]} />
            <button className="story-zone prev" type="button" aria-label={w.prev} onClick={() => go(index - 1)} />
            <button className="story-zone next" type="button" aria-label={w.next} onClick={() => go(index + 1)} />
          </>
        ) : (
          <div className="story-slide story-summary" key="summary">
            <span className="story-kicker">{w.summaryKicker}</span>
            <div className="story-summary-head">
              <Avatar src={avatar} name={who} size={64} />
              <h2 className="story-summary-title">{w.summaryTitle(who)}</h2>
            </div>
            <div className="story-stats">
              {story.summary.map((item, i) => (
                <div key={item.label} className={`story-stat ${i === 0 ? 'lead' : ''}`} style={{ animationDelay: `${i * 50}ms` }}>
                  <span className="story-stat-label">{item.label}</span>
                  <span className="story-stat-value">{item.value}</span>
                </div>
              ))}
            </div>
            <div className="story-actions">
              <button className="button primary" type="button" onClick={download} disabled={saving}>
                <Download size={16} strokeWidth={1.5} aria-hidden />
                {w.download}
              </button>
              <button className="button" type="button" onClick={() => go(0)}>
                <RotateCcw size={16} strokeWidth={1.5} aria-hidden />
                {w.replay}
              </button>
              <span className="fineprint">{w.shareNote}</span>
            </div>
            {story.game === null && games.length > 0 && (
              <div className="story-pick">
                <span className="story-kicker">{w.pickGame}</span>
                <div className="story-pick-list">
                  {games.map((g) => (
                    <button key={g.id} className="story-pick-item" type="button" onClick={() => onPick(g.id)}>
                      <span>{g.name}</span>
                      <span className="muted mono">{w.cards(g.slides.length + 1)}</span>
                      <ChevronRight size={16} strokeWidth={1.5} aria-hidden />
                    </button>
                  ))}
                </div>
              </div>
            )}
            {story.game !== null && (
              <button className="text-button" type="button" onClick={onClose}>
                <ChevronLeft size={16} strokeWidth={1.5} aria-hidden />
                {w.backToHub}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
