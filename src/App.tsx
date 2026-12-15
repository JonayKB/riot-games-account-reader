import { lazy, Suspense, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Account, GameId } from './lib/model'
import { detectLanguage, setLanguage, t, type Lang } from './i18n'
import type { LegalDoc } from './legal/content'
import { LegalPage } from './legal/LegalPage'
import { LanguageSelect } from './components/LanguageSelect'
import { LegalFooter } from './components/LegalFooter'
import { UnofficialCopy } from './components/UnofficialCopy'
import { Landing } from './views/Landing'
import { reducedMotion } from './components/CountUp'

const loadDashboard = () => import('./Dashboard')
const Dashboard = lazy(loadDashboard)

export type Route =
  | 'overview' | 'wrapped' | 'chat' | 'activity' | 'spending' | 'conduct' | 'support' | 'files'
  | `game/${GameId}` | `legal/${LegalDoc}`

const initialLang = detectLanguage()
setLanguage(initialLang)

function readRoute(): Route {
  const r = window.location.hash.replace(/^#\/?/, '')
  return (r || 'overview') as Route
}

export default function App() {
  const [account, setAccount] = useState<Account | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<'noJson' | 'unreadable' | null>(null)
  const [route, setRoute] = useState<Route>(readRoute)
  const [lang, setLang] = useState<Lang>(initialLang)
  const [lastRoute, setLastRoute] = useState<Route>('overview')

  useEffect(() => {
    const onHash = () => setRoute(readRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (r: Route) => {
    if (!route.startsWith('legal/')) setLastRoute(route)
    const apply = () => {
      flushSync(() => setRoute(r))
      window.location.hash = `/${r}`
      window.scrollTo({ top: 0 })
    }
    // Cross-fade between pages where the browser supports it; the new page then runs its own entrance.
    if (r !== route && document.startViewTransition && !reducedMotion()) document.startViewTransition(apply)
    else apply()
  }

  function changeLang(l: Lang) {
    setLanguage(l, true)
    setLang(l)
  }

  async function open(file: File) {
    setLoading(true)
    setError(null)
    try {
      // The reader and the dashboard come in their own chunks, fetched while the zip is read.
      const [{ readExportZip }, { buildAccount }] = await Promise.all([import('./lib/zip'), import('./lib/model'), loadDashboard()])
      const files = await readExportZip(file)
      if (![...files.values()].some((f) => f.isJson)) {
        setError('noJson')
        return
      }
      setAccount(buildAccount(files))
      go('overview')
    } catch {
      setError('unreadable')
    } finally {
      setLoading(false)
    }
  }

  const m = t()
  const languageSelect = <LanguageSelect lang={lang} onChange={changeLang} />
  const openLegal = (d: LegalDoc) => go(`legal/${d}`)

  if (route.startsWith('legal/')) {
    return (
      <div key={lang}>
        <UnofficialCopy />
        <div className="landing-top">{languageSelect}</div>
        <LegalPage
          doc={route.slice(6) as LegalDoc}
          lang={lang}
          onNavigate={openLegal}
          onBack={() => go(account ? lastRoute : 'overview')}
        />
      </div>
    )
  }

  if (!account) {
    return (
      <div key={lang}>
        <UnofficialCopy />
        <Landing
          onFile={open}
          loading={loading}
          error={error ? m.landing[error] : null}
          topRight={languageSelect}
          footer={<LegalFooter lang={lang} onOpen={openLegal} />}
        />
      </div>
    )
  }

  return (
    <div key={lang}>
      <UnofficialCopy />
      <Suspense fallback={<div className="boot" aria-busy="true" />}>
        <Dashboard
          account={account}
          route={route}
          go={go}
          languageSelect={languageSelect}
          legalFooter={<LegalFooter lang={lang} onOpen={openLegal} compact />}
          onClose={() => { setAccount(null); window.location.hash = '' }}
        />
      </Suspense>
    </div>
  )
}
