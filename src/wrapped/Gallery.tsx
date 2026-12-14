import { useEffect, useState, type ReactNode } from 'react'
import { Ticket } from 'lucide-react'
import { formatNumber } from '../lib/values'
import type { PaidCosmetic, ValorantBuy } from './stats'

interface Catalog {
  skins: Record<string, [string, string, number]>
  emotes: Record<string, [string, string?]>
}

interface ValorantCatalog {
  skins: Record<string, string>
  bundles: Record<string, string>
}

let catalog: Promise<Catalog> | null = null
const loadCatalog = () => (catalog ??= import('../data/lol-catalog.json').then((m) => m.default as unknown as Catalog))
let vCatalog: Promise<ValorantCatalog> | null = null
const loadValorant = () => (vCatalog ??= import('../data/valorant-catalog.json').then((m) => m.default as unknown as ValorantCatalog))

function useCatalog<T>(load: () => Promise<T>): T | null {
  const [data, setData] = useState<T | null>(null)
  useEffect(() => {
    let alive = true
    load().then((c) => alive && setData(c)).catch(() => undefined)
    return () => {
      alive = false
    }
  }, [load])
  return data
}

function TileView({ name, sources, sub, tag, shape, placeholder }: {
  name: string; sources: string[]; sub: string; tag?: string; shape: 'portrait' | 'square' | 'wide'; placeholder?: ReactNode
}) {
  const [failed, setFailed] = useState(0)
  const src = sources[failed]
  return (
    <figure className={`sv-tile ${shape}`}>
      <div className="sv-tile-art">
        {src ? <img src={src} alt="" loading="lazy" onError={() => setFailed((f) => f + 1)} /> : placeholder}
        {tag && <span className="sv-tile-tag">{tag}</span>}
      </div>
      <figcaption>
        <span className="sv-tile-name">{name}</span>
        <span className="sv-tile-rp">{sub}</span>
      </figcaption>
    </figure>
  )
}

const VALORANT_MEDIA = 'https://media.valorant-api.com/'

export function ValorantGallery({ items }: { items: ValorantBuy[] }) {
  const data = useCatalog(loadValorant)
  return (
    <div className="sv-gallery wide">
      {items.slice(0, 8).map((item, i) => {
        const key = item.name.toLowerCase()
        const path = data?.skins[key] ?? data?.bundles[key] ?? data?.bundles[key.replace(/ bundle$/, '')]
        return (
          <TileView
            key={`${item.name}-${i}`}
            name={item.name.replace(/ unlock$/i, '')}
            sources={path ? [VALORANT_MEDIA + path] : []}
            sub={`${formatNumber(item.vp)} VP`}
            shape="wide"
            placeholder={<Ticket size={28} strokeWidth={1.5} className="sv-tile-icon" aria-hidden />}
          />
        )
      })}
    </div>
  )
}

const DDRAGON = 'https://ddragon.leagueoflegends.com/cdn/img/champion/loading'
const CDRAGON = 'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default'
const MAX = 12

function Tile({ item, data, giftLabel }: { item: PaidCosmetic; data: Catalog | null; giftLabel: string }) {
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
  return (
    <TileView
      key={sources[0] ?? name}
      name={name}
      sources={sources}
      sub={`${formatNumber(item.rp)} RP`}
      tag={item.gift ? giftLabel : undefined}
      shape={item.kind === 'emote' ? 'square' : 'portrait'}
    />
  )
}

export function Gallery({ items, giftLabel }: { items: PaidCosmetic[]; giftLabel: string }) {
  const data = useCatalog(loadCatalog)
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
