import { webLoginStatus } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const GET = async () => Response.json(await webLoginStatus(), { headers: { 'cache-control': 'no-store' } });
