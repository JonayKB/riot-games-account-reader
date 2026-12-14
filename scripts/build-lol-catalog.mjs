// Builds src/data/lol-catalog.json: League skin and emote names from Riot's public
// Data Dragon and CommunityDragon. Run with `node scripts/build-lol-catalog.mjs`.
import { writeFile } from 'node:fs/promises'

const get = async (url) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.json()
}

const [version] = await get('https://ddragon.leagueoflegends.com/api/versions.json')
const { data } = await get(`https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/championFull.json`)
const skins = {}
for (const champ of Object.values(data)) {
  for (const skin of champ.skins) {
    if (skin.num === 0) continue
    skins[skin.id] = [skin.name, champ.id, skin.num]
  }
}

const emoteList = await get('https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/summoner-emotes.json')
const emotes = {}
for (const e of emoteList) {
  if (!e.id || !e.name) continue
  const icon = e.inventoryIcon?.replace(/^\/lol-game-data\/assets\//i, '').toLowerCase()
  emotes[e.id] = icon ? [e.name, icon] : [e.name]
}

await writeFile(new URL('../src/data/lol-catalog.json', import.meta.url), JSON.stringify({ version, skins, emotes }))
console.log(`version ${version}: ${Object.keys(skins).length} skins, ${Object.keys(emotes).length} emotes`)
