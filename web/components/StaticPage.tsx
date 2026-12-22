import type { Block } from '@/lib/pages'
import { Shell, TopBack } from './shell'

export function StaticPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Shell top={<TopBack fallback="/profil" />} active="profil" sheet="narrow" footer>
      <div className="inner prose">
        <h1 className="mb16">{title}</h1>
        {children}
      </div>
    </Shell>
  )
}

export function Blocks({ items }: { items: Block[] }) {
  return items.map((b, i) =>
    'h' in b ? (
      <h2 key={i} id={b.id}>
        {b.h}
      </h2>
    ) : 'p' in b ? (
      <p key={i}>{b.p}</p>
    ) : (
      <ul key={i}>
        {b.ul.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    ),
  )
}
