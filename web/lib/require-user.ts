import 'server-only';
import { redirect } from 'next/navigation';
import { currentUser } from './auth';

export async function requireUser(path: string) {
  return (await currentUser()) ?? redirect(`/kirish?next=${encodeURIComponent(path)}`);
}
