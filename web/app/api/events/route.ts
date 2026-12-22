import { z } from 'zod';
import { countEvent } from '@/lib/services';

const Body = z.object({ event: z.enum(['call', 'route', 'share']), businessId: z.string().max(64) });

export async function POST(req: Request) {
  const v = Body.safeParse(await req.json().catch(() => null));
  if (!v.success) return new Response(null, { status: 400 });
  await countEvent(v.data.businessId, v.data.event);
  return new Response(null, { status: 204 });
}
