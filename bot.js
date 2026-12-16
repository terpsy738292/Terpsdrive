// Bot TERP'S DRIVE — Cloudflare Pages Function, route /bot (même projet que le site)
// Variables Pages : BOT_TOKEN (Secret), SECRET (Secret)

export async function onRequestGet() {
  return new Response("TERP'S DRIVE bot OK");
}

export async function onRequestPost({ request, env }) {
  if (!env.BOT_TOKEN || !env.SECRET) return new Response('config manquante', { status: 500 });
  if (request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.SECRET)
    return new Response('forbidden', { status: 403 });

  const update = await request.json().catch(() => ({}));
  const m = update.message;
  if (m && m.text && /^\/start(\s|$)/.test(m.text) && m.chat && m.chat.type === 'private') {
    await sendStart(m.chat.id, request, env);
  }
  return new Response('ok');
}

async function sendStart(chatId, request, env) {
  const site = new URL('/', request.url).href; // ex : https://terpsdrive.pages.dev/
  let cfg = {};
  try {
    const r = await fetch(site + 'data/shop.json?t=' + Date.now(), { cache: 'no-store' });
    cfg = (await r.json()).bot || {};
  } catch (e) {}

  const valid = u => /^(https?|tg):\/\//.test(u || '');
  const rows = (cfg.buttons || []).filter(b => b.label && valid(b.url)).map(b => [{ text: b.label, url: b.url }]);
  if (cfg.shopLabel) rows.unshift([{ text: cfg.shopLabel, web_app: { url: site } }]);

  await fetch('https://api.telegram.org/bot' + env.BOT_TOKEN + '/sendMessage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: cfg.text || 'Bienvenue !', reply_markup: { inline_keyboard: rows } })
  });
}
