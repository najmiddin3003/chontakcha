/** Taqqoslash qoidalari. Baza va so'rovga bog'liq emas, shuning uchun alohida sinaladi. */
export type Rankable = { id: string; productKey: string; price: number; km: number; inStock: boolean };
export type Verdict = { cheapest: boolean; best: boolean; offers: number; nearerM?: number; extra?: number };

export const normalize = (s: string) =>
  s.toLowerCase().replace(/[‘’ʻʼ'`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export const productKey = normalize;

/** "Eng foydali": eng arzonidan kamida 300 m yaqin va ko'pi bilan 5% qimmat taklif. */
const MIN_NEARER_KM = 0.3;
const MAX_EXTRA = 0.05;

export function judge(items: Rankable[]): Map<string, Verdict> {
  const groups = new Map<string, Rankable[]>();
  for (const i of items) if (i.inStock) groups.set(i.productKey, [...(groups.get(i.productKey) ?? []), i]);
  const out = new Map<string, Verdict>();
  for (const i of items) out.set(i.id, { cheapest: false, best: false, offers: groups.get(i.productKey)?.length ?? 0 });
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const cheapest = [...g].sort((a, b) => a.price - b.price || a.km - b.km)[0];
    out.get(cheapest.id)!.cheapest = true;
    const best = g
      .filter((i) => i !== cheapest && cheapest.km - i.km >= MIN_NEARER_KM && i.price <= cheapest.price * (1 + MAX_EXTRA))
      .sort((a, b) => a.price - b.price || a.km - b.km)[0];
    if (best) Object.assign(out.get(best.id)!, { best: true, nearerM: Math.round((cheapest.km - best.km) * 100) * 10, extra: best.price - cheapest.price });
  }
  return out;
}
