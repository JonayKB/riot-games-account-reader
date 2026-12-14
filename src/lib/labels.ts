import { humanize } from './values'

const LABELS: Record<string, string> = {
  // Report categories
  ASSISTING_ENEMY_TEAM: 'Ayudar al equipo enemigo',
  BOTTING: 'Uso de bots',
  DISRESPECTFUL_BEHAVIOR: 'Falta de respeto',
  LEAVING_AFK: 'Abandono o AFK',
  VERBAL_ABUSE: 'Abuso verbal',
  COMMS_ABUSE_VOICE: 'Abuso por voz',
  COMMS_ABUSE_TEXT: 'Abuso por chat',
  THIRD_PARTY_TOOLS: 'Programas de terceros',
  CHEATING: 'Trampas',
  HATE_SPEECH: 'Discurso de odio',
  NEGATIVE_ATTITUDE: 'Actitud negativa',
  INAPPROPRIATE_NAME: 'Nombre inapropiado',
  GRIEFING: 'Sabotaje',
  // Penalties
  CHAT_RESTRICTION: 'Restricción de chat',
  REPUTATION_LIMIT: 'Límite por reputación',
  HONOR_RESTRICTION: 'Restricción de honor',
  QUEUE_DELAY: 'Retraso de cola',
  RANKED_RESTRICTION: 'Restricción de clasificatorias',
  TIME_BAN: 'Suspensión temporal',
  PERMANENT_BAN: 'Suspensión permanente',
  GAMES_PLAYED: 'Por partidas jugadas',
  LEAVER_BUSTER: 'Leaver Buster',
  DISRUPTIVE_COMMUNICATION: 'Comunicación disruptiva',
  PERMANENT: 'Permanente',
  TIMEOUT: 'Temporal',
  LAPSED: 'Cumplida',
  ACTIVE: 'Activa',
  LEAGUE_OF_LEGENDS: 'League of Legends',
  // Chat
  pre_game: 'Selección de campeones',
  in_game: 'Partida',
  post_game: 'Después de la partida',
  ALL: 'Todos',
  TEAM: 'Equipo',
  PARTY_6: 'Grupo',
  PARTY: 'Grupo',
  // Outcomes
  Win: 'Victoria',
  Victory: 'Victoria',
  Loss: 'Derrota',
  Defeat: 'Derrota',
  Draw: 'Empate',
  Tie: 'Empate',
  Noncompetitive: 'Sin competir',
  Desconocido: 'Desconocido',
}

export function label(key: string): string {
  if (!key) return '—'
  return LABELS[key] ?? (/^[A-Z0-9_]+$/.test(key) || key.includes('_') ? humanize(key) : key)
}
