import { error, json, mutation } from '@/lib/api';
import { bearerUser } from '@/lib/auth';
import { deleteUser } from '@/lib/services';

export async function GET(req: Request) {
  const u = await bearerUser(req);
  return u ? json({ id: u.id, name: u.name, phone: u.phone }) : error('Avval kiring', 401);
}

export const DELETE = mutation((user) => deleteUser(user.id));
