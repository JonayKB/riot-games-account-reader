import { useMemo, useState } from 'react'
import { FileJson, FileText } from 'lucide-react'
import type { Account } from '../lib/model'
import { DataTable } from '../components/DataTable'
import { RecordView } from '../components/Record'
import { Card, Empty, PageHead } from '../components/ui'
import { asRows, formatNumber } from '../lib/values'
import { t } from '../i18n'

const MAX_JSON = 400_000

function size(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export function Files({ account }: { account: Account }) {
  const f = t().files
  const files = useMemo(() => [...account.files.values()].sort((a, b) => a.path.localeCompare(b.path)), [account.files])
  const [path, setPath] = useState(files.find((f) => f.size > 2)?.path ?? files[0]?.path)
  const [raw, setRaw] = useState(false)
  const file = files.find((f) => f.path === path)

  const groups = useMemo(() => {
    const g = new Map<string, typeof files>()
    for (const f of files) {
      const folder = f.path.includes('/') ? f.path.split('/').slice(0, -1).join('/') : '/'
      g.set(folder, [...(g.get(folder) ?? []), f])
    }
    return [...g]
  }, [files])

  const text = useMemo(() => {
    if (!file) return ''
    const s = typeof file.data === 'string' ? file.data : JSON.stringify(file.data, null, 2)
    return s.length > MAX_JSON ? `${s.slice(0, MAX_JSON)}\n\n${f.truncated}` : s
  }, [file])

  function download() {
    if (!file) return
    const blob = new Blob([typeof file.data === 'string' ? file.data : JSON.stringify(file.data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = file.path.split('/').pop() ?? 'file.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const rows = file && Array.isArray(file.data) ? asRows(file.data) : []
  const record = file && file.data && typeof file.data === 'object' && !Array.isArray(file.data) ? (file.data as Record<string, unknown>) : null

  return (
    <div className="enter">
      <PageHead title={f.title} sub={f.sub(formatNumber(files.length))} />
      <div className="files">
        <Card className="file-list">
          {groups.map(([folder, list]) => (
            <div key={folder}>
              <div className="file-group mono">{folder}/ <span className="muted">{list.length}</span></div>
              {list.map((file) => (
                <button key={file.path} className="file-item" type="button" aria-current={file.path === path} onClick={() => setPath(file.path)} title={file.path}>
                  {file.isJson ? <FileJson size={16} strokeWidth={1.5} aria-hidden /> : <FileText size={16} strokeWidth={1.5} aria-hidden />}
                  <span className="name">{file.path.split('/').pop()}</span>
                  <span className="size">{size(file.size)}</span>
                </button>
              ))}
            </div>
          ))}
        </Card>
        {file ? (
          <Card
            title={<span className="mono" style={{ fontSize: 14 }}>{file.path}</span>}
            actions={
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="button" type="button" aria-pressed={raw} onClick={() => setRaw((v) => !v)}>JSON</button>
                <button className="button" type="button" onClick={download}>{t().common.download}</button>
              </div>
            }
          >
            {raw || (!rows.length && !record) ? (
              <pre className="json">{text}</pre>
            ) : rows.length ? (
              <DataTable rows={rows} filename={file.path.split('/').pop()?.replace(/\.json$/, '') ?? 'data'} />
            ) : record && Object.keys(record).length ? (
              <RecordView record={record} />
            ) : (
              <Empty>{f.emptyFile}</Empty>
            )}
          </Card>
        ) : (
          <Empty>{f.pick}</Empty>
        )}
      </div>
    </div>
  )
}
