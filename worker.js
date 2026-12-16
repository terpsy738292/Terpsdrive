// TERP'S DRIVE IDF — un seul Worker : site (fichiers statiques) + bot sur /bot
// Variables (Secret) : BOT_TOKEN, SECRET

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/bot') return handleBot(request, env);
    if (url.pathname === '/bot/status') {
      const { cfg, source } = await readBotConfig(request, env);
      return Response.json({ source: source, text: cfg.text || null, shopLabel: cfg.shopLabel || null,
        buttons: (cfg.buttons || []).length, version: 3 });
    }
    return env.ASSETS.fetch(request);
  }
};

async function handleBot(request, env) {
  if (request.method === 'GET') return new Response("TERP'S DRIVE bot OK");
  if (request.method !== 'POST') return new Response('method not allowed', { status: 405 });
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

// Source à jour : le fichier du repo sur GitHub (mis à jour quelques secondes après chaque publication).
// Si le repo est privé ou inaccessible, on repasse sur le fichier du site.
const DEFAULT_RAW = 'https://raw.githubusercontent.com/terpsy738292/Terpsdrive/main/data/shop.json';

async function readBotConfig(request, env) {
  const raw = env.SHOP_RAW_URL || DEFAULT_RAW;
  try {
    const r = await fetch(raw + '?t=' + Date.now(), { cache: 'no-store' });
    if (r.ok) return { cfg: (await r.json()).bot || {}, source: 'github' };
    var why = 'github ' + r.status;
  } catch (e) { var why = 'github erreur'; }
  try {
    // Fichier statique du même Worker (un Worker ne peut pas s'appeler lui-même par son adresse publique)
    const asset = env.ASSETS
      ? await env.ASSETS.fetch(new Request(new URL('/data/shop.json', request.url)))
      : await fetch(new URL('/data/shop.json', request.url).href, { cache: 'no-store' });
    if (asset.ok) return { cfg: (await asset.json()).bot || {}, source: 'site (' + why + ')' };
  } catch (e) {}
  return { cfg: {}, source: 'aucune (' + why + ')' };
}

async function sendStart(chatId, request, env) {
  const site = new URL('/', request.url).href;
  const { cfg } = await readBotConfig(request, env);

  const valid = u => /^(https?|tg):\/\//.test(u || '');
  const rows = (cfg.buttons || []).filter(b => b.label && valid(b.url)).map(b => [{ text: b.label, url: b.url }]);
  if (cfg.shopLabel) rows.unshift([{ text: cfg.shopLabel, web_app: { url: site } }]);

  await fetch('https://api.telegram.org/bot' + env.BOT_TOKEN + '/sendMessage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: cfg.text || 'Bienvenue !', reply_markup: { inline_keyboard: rows } })
  });
}
