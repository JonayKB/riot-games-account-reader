// Builds src/data/valorant-catalog.json: weapon skin and bundle art paths by display
// name, from the community VALORANT API (valorant-api.com), which serves Riot's assets.
// Run with `node scripts/build-valorant-catalog.mjs`.
import { writeFile } from 'node:fs/promises'

const HOST = 'https://media.valorant-api.com/'
const get = async (url) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return (await res.json()).data
}
const path = (url) => (url && url.startsWith(HOST) ? url.slice(HOST.length) : null)

const skins = {}
for (const s of await get('https://valorant-api.com/v1/weapons/skins')) {
  const icon = path(s.displayIcon) ?? path(s.chromas?.[0]?.fullRender) ?? path(s.chromas?.[0]?.displayIcon)
  if (icon) skins[s.displayName.toLowerCase()] = icon
}
const bundles = {}
for (const b of await get('https://valorant-api.com/v1/bundles')) {
  const icon = path(b.displayIcon2) ?? path(b.displayIcon)
  if (icon) bundles[b.displayName.toLowerCase()] = icon
}
await writeFile(new URL('../src/data/valorant-catalog.json', import.meta.url), JSON.stringify({ skins, bundles }))
console.log(`${Object.keys(skins).length} skins, ${Object.keys(bundles).length} bundles`)
