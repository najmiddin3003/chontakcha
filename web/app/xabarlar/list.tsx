import Link from 'next/link'
import { conversations } from '@/lib/queries'
import type { ConvRow } from '@/lib/types'
import { relShort, shortName } from '@/lib/format'
import { Avatar, Empty, PersonAvatar } from '@/components/ui'

export const loadConvs = conversations

export function ConvList({ rows, activeId, empty = true }: { rows: ConvRow[]; activeId?: string; empty?: boolean }) {
  if (!rows.length && empty)
    return <Empty icon="chat" title="Hali xabar yo‘q" text="E’lon sahifasida “Chat” tugmasini bosib sotuvchiga yozing." />
  return (
    <div className="list">
      {rows.map((r) => (
        <Link key={r.id} href={`/xabarlar/${r.id}`} className={`conv${r.unread ? ' unread' : ''}`} style={r.id === activeId ? { background: 'var(--tint)' } : undefined}>
          {r.role === 'buyer' ? <Avatar name={r.biz_name} color={r.biz_color} src={r.biz_logo} /> : <PersonAvatar name={r.buyer_name} />}
          <span className="grow">
            <span className="n">
              <span className="ellipsis">{r.role === 'buyer' ? r.biz_name : shortName(r.buyer_name)}</span>
              {r.role === 'seller' && <span className="tag blue" style={{ height: 20, fontSize: 11 }}>Xaridor</span>}
            </span>
            {r.l_title && <span className="l ellipsis" style={{ display: 'block' }}>{r.l_title}</span>}
            <span className="x ellipsis" style={{ display: 'block' }}>
              {r.last_text || 'Suhbat boshlandi'}
            </span>
          </span>
          <span className="side">
            <span className="tm">{relShort(r.last_at)}</span>
            {r.unread > 0 && <span className="badge-n" style={{ border: 0 }}>{r.unread}</span>}
          </span>
        </Link>
      ))}
    </div>
  )
}
