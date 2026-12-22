import { json } from '@/lib/api';
import { endSession } from '@/lib/auth';

export async function POST(req: Request) {
  await endSession(req.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1]);
  return json({ ok: true });
}
