'use client'
import { useState, useTransition } from 'react'
import { blockChat } from '@/app/_actions/chat'
import { reportChat } from '@/app/_actions/social'
import { CHAT_REPORT_REASONS } from '@/lib/categories'
import { Icon } from '../Icon'
import { Drawer } from './Drawer'
import { toast } from './Toaster'

/** Suhbatdagi “⋯” tugmasi: shikoyat qilish va bloklash. */
export function ChatMenu({ convId, blocked, mine }: { convId: string; blocked: boolean; mine: boolean }) {
  const [open, setOpen] = useState<null | 'menu' | 'report'>(null)
  const [reason, setReason] = useState(CHAT_REPORT_REASONS[0])
  const [pending, start] = useTransition()
  const toggle = () =>
    start(async () => {
      const r = await blockChat(convId, !blocked)
      setOpen(null)
      toast(r.ok ? (blocked ? 'Blokdan chiqarildi' : 'Bloklandi — endi u sizga yoza olmaydi') : r.error || 'Xatolik')
    })
  return (
    <>
      <button type="button" className="btn btn-ghost btn-xs btn-icon" aria-label="Amallar" onClick={() => setOpen('menu')} style={{ width: 36 }}>
        <Icon name="more" />
      </button>
      {open === 'menu' && (
        <Drawer title="Suhbat" onClose={() => setOpen(null)}>
          <div className="list">
            <button type="button" className="row" onClick={() => setOpen('report')}>
              <span className="itile amber">
                <Icon name="flag" />
              </span>
              <span className="grow t">Shikoyat qilish</span>
            </button>
            {(!blocked || mine) && (
              <button type="button" className="row danger" onClick={toggle} disabled={pending}>
                <span className="itile red">
                  <Icon name="ban" />
                </span>
                <span className="grow t">{blocked ? 'Blokdan chiqarish' : 'Bloklash'}</span>
              </button>
            )}
          </div>
        </Drawer>
      )}
      {open === 'report' && (
        <Drawer
          title="Shikoyat"
          onClose={() => setOpen(null)}
          footer={
            <button
              type="button"
              className="btn btn-primary btn-block"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await reportChat(convId, reason, '')
                  setOpen(null)
                  toast(r.ok ? 'Rahmat! Ma’muriyat tekshiradi.' : r.error || 'Xatolik')
                })
              }
            >
              Yuborish
            </button>
          }
        >
          <div className="list">
            {CHAT_REPORT_REASONS.map((r) => (
              <label key={r} className="row" style={{ cursor: 'pointer' }}>
                <input type="radio" name="chat-reason" checked={reason === r} onChange={() => setReason(r)} style={{ width: 20, height: 20, accentColor: 'var(--mid)' }} />
                <span className="grow t">{r}</span>
              </label>
            ))}
          </div>
        </Drawer>
      )}
    </>
  )
}
