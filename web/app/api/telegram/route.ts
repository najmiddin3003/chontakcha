import { timingSafeEqual } from 'node:crypto';
import { type Update, handleUpdate } from '@/lib/telegram';

export async function POST(req: Request) {
  const want = Buffer.from(process.env.TELEGRAM_WEBHOOK_SECRET ?? '');
  const got = Buffer.from(req.headers.get('x-telegram-bot-api-secret-token') ?? '');
  if (!want.length || want.length !== got.length || !timingSafeEqual(want, got)) return new Response(null, { status: 401 });
  await handleUpdate((await req.json()) as Update);
  return Response.json({ ok: true });
}
