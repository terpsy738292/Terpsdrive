// Bot Telegram TERP'S DRIVE IDF — long polling, zéro dépendance (Node 18+)
// Répond à /start avec le texte + boutons inline définis dans le dashboard (data/shop.json)
const { BOT_TOKEN, SHOP_URL, APP_URL } = process.env;
if (!BOT_TOKEN || !SHOP_URL || !APP_URL) {
  console.error('Variables manquantes : BOT_TOKEN, SHOP_URL, APP_URL');
  process.exit(1);
}
const API = `https://api.telegram.org/bot${BOT_TOKEN}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tg = (method, body) =>
  fetch(`${API}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  }).then(r => r.json());

let cache = { t: 0, bot: {} };
async function getCfg() {
  if (Date.now() - cache.t < 30000) return cache.bot;
  try {
    const r = await fetch(SHOP_URL + '?t=' + Date.now());
    cache = { t: Date.now(), bot: (await r.json()).bot || {} };
  } catch (e) {
    console.error('shop.json illisible :', e.message);
  }
  return cache.bot;
}

async function onStart(chatId) {
  const cfg = await getCfg();
  const rows = (cfg.buttons || [])
    .filter(b => b.label && /^(https?|tg):\/\//.test(b.url))
    .map(b => [{ text: b.label, url: b.url }]);
  if (cfg.shopLabel) rows.unshift([{ text: cfg.shopLabel, web_app: { url: APP_URL } }]);
  const res = await tg('sendMessage', {
    chat_id: chatId,
    text: cfg.text || 'Bienvenue !',
    reply_markup: { inline_keyboard: rows }
  });
  if (!res.ok) console.error('sendMessage :', res.description);
}

async function main() {
  await tg('deleteWebhook'); // le polling ne marche pas si un webhook est actif
  const me = await tg('getMe');
  if (!me.ok) { console.error('Token invalide :', me.description); process.exit(1); }
  console.log('Bot démarré : @' + me.result.username);
  let offset = 0;
  for (;;) {
    try {
      const r = await tg('getUpdates', { offset, timeout: 50, allowed_updates: ['message'] });
      if (!r.ok) { console.error('getUpdates :', r.description); await sleep(5000); continue; }
      for (const u of r.result) {
        offset = u.update_id + 1;
        const m = u.message;
        if (m && m.text && m.text.startsWith('/start') && m.chat.type === 'private')
          onStart(m.chat.id).catch(e => console.error(e.message));
      }
    } catch (e) {
      console.error('Erreur réseau :', e.message);
      await sleep(5000);
    }
  }
}
main();
