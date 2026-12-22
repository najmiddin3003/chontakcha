import { one, tx } from './db'
import { revokeApple } from './apple'

/** Hisobni butunlay o‘chiradi. Biznes e’lonlari yashiriladi, biznesdagi aloqa ma’lumotlari ham tozalanadi. */
export async function deleteAccountCore(userId: string) {
  const u = await one<{ apple_refresh: string | null }>(`select apple_refresh from users where id = $1`, [userId])
  if (u?.apple_refresh) await revokeApple(u.apple_refresh)
  await tx([
    { text: `update listings set status = 'deleted' where business_id in (select id from businesses where owner_id = $1)`, params: [userId] },
    { text: `delete from conversations where business_id in (select id from businesses where owner_id = $1)`, params: [userId] },
    {
      text: `update businesses set status = 'deleted', owner_id = null, phone = null, address = '', about = '', logo_url = null where owner_id = $1`,
      params: [userId],
    },
    { text: `delete from login_tokens where user_id = $1`, params: [userId] },
    { text: `delete from events where user_id = $1`, params: [userId] },
    { text: `delete from users where id = $1`, params: [userId] },
  ])
}
