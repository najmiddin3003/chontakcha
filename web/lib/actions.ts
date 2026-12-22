'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { beginLogin, currentUser, rememberLogin, safeNext, webLogout } from './auth';
import * as svc from './services';

const NO_USER: svc.Result = { ok: false, error: 'Avval kiring' };

export async function startTelegramLogin(next: string) {
  const r = await beginLogin();
  if ('error' in r) return { ok: false as const, error: r.error };
  await rememberLogin(r.poll, safeNext(next));
  return { ok: true as const, link: r.link, app: r.app };
}

export async function toggleFavorite(id: string, on: boolean) {
  const u = await currentUser();
  return u ? svc.setFavorite(u.id, id, on) : NO_USER;
}

export async function toggleFollow(id: string, on: boolean) {
  const u = await currentUser();
  return u ? svc.setFollow(u.id, id, on) : NO_USER;
}

export async function reportListing(id: string, reason: string, details: string) {
  const u = await currentUser();
  return u ? svc.report(u.id, id, reason, details) : NO_USER;
}

export async function leaveReview(id: string, rating: number, body: string) {
  const u = await currentUser();
  if (!u) return NO_USER;
  const r = await svc.review(u.id, id, rating, body);
  if (r.ok) revalidatePath(`/e/${id}`);
  return r;
}

export async function logout() {
  await webLogout();
  redirect('/');
}

export async function deleteAccount() {
  const u = await currentUser();
  if (u) await svc.deleteUser(u.id);
  await webLogout();
  redirect('/');
}
