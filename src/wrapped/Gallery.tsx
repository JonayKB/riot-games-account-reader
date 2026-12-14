import { useEffect, useState } from 'react'
import { formatNumber } from '../lib/values'
import type { PaidCosmetic } from './stats'

interface Catalog {
  skins: Record<string, [string, string, number]>
  emotes: Record<string, [string, string?]>
}

let catalog: Promise<Catalog> | null = null
const loadCatalog = () => (catalog ??= import('../data/lol-catalog.json').then((m) => m.default as unknown as Catalog))

const DDRAGON = 'https://ddragon.leagueoflegends.com/cdn/img/champion/loading'
const CDRAGON = 'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default'
const MAX = 12

function Tile({ item, data, giftLabel }: { item: PaidCosmetic; data: Catalog | null; giftLabel: string }) {
  const [failed, setFailed] = useState(0)
  let name = `#${item.id}`
  const sources: string[] = []
  if (item.kind === 'skin') {
    const skin = data?.skins[item.id]
    if (skin) {
      name = skin[0]
      sources.push(`${DDRAGON}/${skin[1]}_${skin[2]}.jpg`)
      // Some variants have no art of their own: fall back to the champion's
      sources.push(`${DDRAGON}/${skin[1]}_0.jpg`)
    }
  } else {
    const emote = data?.emotes[item.id]
    if (emote) {
      name = emote[0]
      if (emote[1]) sources.push(`${CDRAGON}/${emote[1]}`)
    }
  }
  const src = sources[failed]
  return (
    <figure className={`sv-tile ${item.kind}`}>
      <div className="sv-tile-art">
        {src ? <img src={src} alt="" loading="lazy" onError={() => setFailed((f) => f + 1)} /> : null}
        {item.gift && <span className="sv-tile-tag">{giftLabel}</span>}
      </div>
      <figcaption>
        <span className="sv-tile-name">{name}</span>
        <span className="sv-tile-rp">{formatNumber(item.rp)} RP</span>
      </figcaption>
    </figure>
  )
}

export function Gallery({ items, giftLabel }: { items: PaidCosmetic[]; giftLabel: string }) {
  const [data, setData] = useState<Catalog | null>(null)
  useEffect(() => {
    let alive = true
    loadCatalog().then((c) => alive && setData(c)).catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])
  const shown = items.slice(0, MAX)
  return (
    <div className="sv-gallery">
      {shown.map((item, i) => (
        <Tile key={`${item.kind}-${item.id}-${i}`} item={item} data={data} giftLabel={giftLabel} />
      ))}
      {items.length > MAX && <div className="sv-tile-more">+{formatNumber(items.length - MAX)}</div>}
    </div>
  )
}
