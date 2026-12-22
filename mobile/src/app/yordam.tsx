import { useState } from 'react'
import { HELP } from '@shared/pages'
import { Card, Icon, Press, T } from '@/ui/core'
import { Head, P, Page } from '@/ui/prose'

export default function Help() {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <Page title="Yordam">
      {HELP.filter((x) => !x.pay).map(({ q, a }) => (
        <Card key={q} style={{ marginBottom: 10, borderRadius: 16, paddingVertical: 0, paddingHorizontal: 16 }}>
          <Press onPress={() => setOpen(open === q ? null : q)} accessibilityState={{ expanded: open === q }} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 14 }}>
            <T s={15.5} w={700} grow>
              {q}
            </T>
            <Icon name="chevd" size={18} />
          </Press>
          {open === q && <P mt={-4}>{a + '\n'}</P>}
        </Card>
      ))}
      <Head>Savolingiz qoldimi?</Head>
      <P mt={0}>Telegram botimizga yozing yoki “Xabarlar” bo‘limidan sotuvchiga murojaat qiling.</P>
    </Page>
  )
}
