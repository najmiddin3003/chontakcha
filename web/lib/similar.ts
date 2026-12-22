import { one } from './db'
import { VISIBLE } from './listings'
import { normText, tokens } from './text'

type Range = { n: number; min: number; max: number }

/** Yangi e’lon yozilayotganda: yaqin atrofdagi o‘xshash e’lonlar narx oralig‘i. */
export async function similarPrices(input: { title: string; unit: string; category: string; exclude: string }): Promise<Range> {
  const title = input.title.slice(0, 80)
  const norm = normText(title)
  if (norm.length < 3) return { n: 0, min: 0, max: 0 }
  let r = await one<Range>(
    `select count(*)::int as n, min(l.price) as min, max(l.price) as max from listings l join businesses b on b.id = l.business_id
     where ${VISIBLE} and l.norm_title = $1 and l.unit = $2 and l.id <> $3`,
    [norm, input.unit, input.exclude],
  )
  if (!r || r.n < 1) {
    const toks = tokens(title).filter((t) => t.length >= 3).slice(0, 3)
    if (toks.length && input.category) {
      const params: unknown[] = [input.unit, input.category, input.exclude]
      const conds = toks.map((t) => {
        params.push('%' + t + '%')
        return `l.norm_title like $${params.length}`
      })
      r = await one<Range>(
        `select count(*)::int as n, min(l.price) as min, max(l.price) as max from listings l join businesses b on b.id = l.business_id
         where ${VISIBLE} and l.unit = $1 and l.category = $2 and l.id <> $3 and ${conds.join(' and ')}`,
        params,
      )
    }
  }
  return { n: r?.n || 0, min: r?.min || 0, max: r?.max || 0 }
}
