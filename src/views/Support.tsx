import { useState } from 'react'
import type { Account } from '../lib/model'
import { asRows, formatDateTime, parseDate, str } from '../lib/values'
import { Card, Empty, PageHead, RichText } from '../components/ui'

export function Support({ account }: { account: Account }) {
  const tickets = account.tickets
  const sources = account.datasets.filter((d) => d.game === 'support').map((d) => d.path)
  const [selected, setSelected] = useState(0)
  const ticket = tickets[selected]

  return (
    <div className="enter">
      <PageHead title="Soporte" sub="Los tickets que abriste con el soporte de Riot y cada respuesta" source={sources} />
      {!tickets.length ? (
        <Empty>Tu export no incluye tickets de soporte</Empty>
      ) : (
        <div className="chat">
          <Card className="chat-list">
            <div className="chat-list-items">
              {tickets.map((t, i) => (
                <button key={str(t.ticket_id ?? t.id) || i} className="chat-item" type="button" aria-current={i === selected} onClick={() => setSelected(i)}>
                  <span className="when">{str(t.subject) || `Ticket ${str(t.ticket_id ?? t.id)}`}</span>
                  <span className="muted mono" style={{ fontSize: 12 }}>{str(t.status)}</span>
                  <span className="preview num">{formatDateTime(parseDate(t.create_datetime))}</span>
                </button>
              ))}
            </div>
          </Card>
          {ticket && (
            <Card
              title={str(ticket.subject) || 'Ticket'}
              actions={<span className="tag">#{str(ticket.ticket_id ?? ticket.id)}</span>}
            >
              <div className="thread">
                {asRows(ticket.comments).map((c, i) => {
                  const author = str(c.author) || 'Desconocido'
                  const isAgent = /agent|riot/i.test(author)
                  return (
                    <div key={i} className={`comment ${isAgent ? '' : 'player'}`}>
                      <div className="comment-head">
                        <span>{isAgent ? 'Soporte de Riot' : author === 'End-user' || author === 'Player' ? 'Tú' : author}</span>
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
