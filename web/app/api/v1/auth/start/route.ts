import { error, json } from '@/lib/api';
import { beginLogin } from '@/lib/auth';

export async function POST() {
  const r = await beginLogin();
  return 'error' in r ? error(r.error, 429) : json(r);
}
