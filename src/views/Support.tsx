import { useState } from 'react'
import type { Account } from '../lib/model'
import { asRows, formatDateTime, parseDate, str } from '../lib/values'
import { Card, Empty, PageHead, RichText } from '../components/ui'
import { t } from '../i18n'

export function Support({ account }: { account: Account }) {
  const s = t().support
  const tickets = account.tickets
  const sources = account.datasets.filter((d) => d.game === 'support').map((d) => d.path)
  const [selected, setSelected] = useState(0)
  const ticket = tickets[selected]

  return (
    <div className="enter">
      <PageHead title={s.title} sub={s.sub} source={sources} />
      {!tickets.length ? (
        <Empty>{s.none}</Empty>
      ) : (
        <div className="chat">
          <Card className="chat-list">
            <div className="chat-list-items">
              {tickets.map((tk, i) => (
                <button key={str(tk.ticket_id ?? tk.id) || i} className="chat-item" type="button" aria-current={i === selected} onClick={() => setSelected(i)}>
                  <span className="when">{str(tk.subject) || `${s.ticket} ${str(tk.ticket_id ?? tk.id)}`}</span>
                  <span className="muted mono" style={{ fontSize: 12 }}>{str(tk.status)}</span>
                  <span className="preview num">{formatDateTime(parseDate(tk.create_datetime))}</span>
                </button>
              ))}
            </div>
          </Card>
          {ticket && (
            <Card
              title={str(ticket.subject) || s.ticket}
              actions={<span className="tag">#{str(ticket.ticket_id ?? ticket.id)}</span>}
            >
              <div className="thread">
                {asRows(ticket.comments).map((c, i) => {
                  const author = str(c.author) || t().common.unknown
                  const isAgent = /agent|riot/i.test(author)
                  return (
                    <div key={i} className={`comment ${isAgent ? '' : 'player'}`}>
                      <div className="comment-head">
                        <span>{isAgent ? s.riotSupport : author === 'End-user' || author === 'Player' ? s.you : author}</span>
                        <span className="mono num" style={{ fontSize: 12 }}>{formatDateTime(parseDate(c.create_datetime))}</span>
                      </div>
                      <div className="comment-body"><RichText text={str(c.comment ?? c.body)} /></div>
                    </div>
                  )
                })}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
