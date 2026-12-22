import { json } from '@/lib/api';
import { finishLogin } from '@/lib/auth';

/** Ilova {poll} yuboradi; tasdiqlangan bo'lsa bir marta sessiya tokenini oladi. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  return json(await finishLogin(typeof b?.poll === 'string' ? b.poll : undefined));
}
