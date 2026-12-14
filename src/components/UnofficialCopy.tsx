import { TriangleAlert } from 'lucide-react'
import { SITE_URL } from '../legal/content'

const OFFICIAL_HOSTS = ['riot.jonaykb.com', 'jonaykb.github.io', 'localhost', '127.0.0.1']

/** Shown when the built site is served from somewhere other than the official address. */
export function UnofficialCopy() {
  if (OFFICIAL_HOSTS.includes(window.location.hostname)) return null
  return (
    <div className="unofficial" role="alert">
      <TriangleAlert size={16} strokeWidth={1.5} aria-hidden />
      <span>
        Unauthorised copy. The official site is <a href={SITE_URL}>{SITE_URL}</a>
      </span>
    </div>
  )
}
