import { useState } from 'react'
import { post } from '@/lib/api'
import { Btn } from './core'
import { toast } from './toast'

export function ConfirmAll({ sm, grow, block, onDone }: { sm?: boolean; grow?: boolean | number; block?: boolean; onDone?: () => void }) {
  const [busy, setBusy] = useState(false)
  return (
    <Btn
      sm={sm}
      grow={grow}
      block={block}
      icon="check"
      label="Hammasi to‘g‘ri"
      busy={busy}
      onPress={async () => {
        setBusy(true)
        const r = await post<{ n?: number }>('seller/prices/confirm')
        setBusy(false)
        toast(r.ok ? `${r.n ?? 0} ta e’lon narxi tasdiqlandi` : r.error)
        if (r.ok) onDone?.()
      }}
    />
  )
}
