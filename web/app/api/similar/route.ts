import { similarPrices } from '@/lib/similar'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams
  return Response.json(await similarPrices({ title: sp.get('t') || '', unit: sp.get('u') || 'so‘m', category: sp.get('k') || '', exclude: sp.get('x') || '' }))
}
