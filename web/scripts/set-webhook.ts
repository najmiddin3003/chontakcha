/** Botga sayt manzilini bildiradi. Bir marta, domen o'zgarsa qayta ishga tushiriladi. */
const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_WEBHOOK_SECRET: secret, SITE_URL: site } = process.env;
if (!token || !secret || !site?.startsWith('https://')) throw new Error('TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET va https bilan boshlanadigan SITE_URL kerak');
const r = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ url: `${site}/api/telegram`, secret_token: secret, allowed_updates: ['message'] }),
});
console.log(await r.text());
export {};
