import { asRows, formatDateTime, humanize, isObject, parseDate, str, type Row } from '../lib/values'
import { label } from '../lib/labels'
import { DataTable } from './DataTable'

const DATE_KEY = /date|time|created|_utc$/i

const FIELD_LABELS: Record<string, string> = {
  date_of_birth: 'Fecha de nacimiento',
  email: 'Correo',
  game_name: 'Nombre de juego',
  tagline: 'Tag',
  username: 'Usuario',
  riot_id: 'Riot ID',
  lol_platform: 'Servidor de LoL',
  phone_number: 'Teléfono (Clash)',
  real_name: 'Nombre real',
  blue_motes: 'Esencia azul',
  poro_coins: 'Monedas poro',
  wild_cores: 'Núcleos salvajes',
  backpack: 'Mochila',
  banners: 'Estandartes',
  baubles: 'Adornos',
  champions: 'Campeones',
  emotes: 'Emotes',
  icon_borders: 'Bordes de icono',
  skins: 'Aspectos',
  summoner_icons: 'Iconos de invocador',
}

export function fieldLabel(key: string) {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key]
  const l = label(key)
  return l === key ? humanize(key) : l
}

function Value({ name, value }: { name: string; value: unknown }) {
  if (value === null || value === undefined || value === '') return <span className="muted">—</span>
  if (Array.isArray(value)) {
    if (!value.length) return <span className="muted">Vacío</span>
    const rows = asRows(value)
    if (rows.length === value.length) return <DataTable rows={rows} filename={name} />
    return (
      <div className="chips">
        {value.map((v, i) => <span className="tag" key={i}>{str(isObject(v) ? JSON.stringify(v) : v)}</span>)}
      </div>
    )
  }
  if (isObject(value)) {
    if (!Object.keys(value).length) return <span className="muted">Vacío</span>
    return <RecordView record={value} />
  }
  if (typeof value === 'boolean') return <>{value ? 'Sí' : 'No'}</>
  if (DATE_KEY.test(name)) {
    const d = parseDate(value)
    if (d) return <span className="num">{/^\d{4}-\d{2}-\d{2}$/.test(str(value)) ? str(value) : formatDateTime(d)}</span>
  }
  return <span className="num">{str(value)}</span>
}

/** A single JSON object as a definition list; nested lists become tables or tags. */
export function RecordView({ record }: { record: Row }) {
  return (
    <dl className="kv">
      {Object.entries(record).map(([k, v]) => (
        <div key={k} style={{ display: 'contents' }}>
          <dt>{fieldLabel(k)}</dt>
          <dd><Value name={k} value={v} /></dd>
        </div>
      ))}
    </dl>
  )
}
