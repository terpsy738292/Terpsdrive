/* TERP'S DRIVE IDF — app statique. Données = data/shop.json (GitHub Pages). */
const $ = id => document.getElementById(id);
const tg = window.Telegram && Telegram.WebApp;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const CAT_COLORS = { LAIT: '#60A5FA', 'ÉPICERIE': '#C9A84C', EPICERIE: '#C9A84C', BIO: '#34D399', FROMAGERIE: '#FBBF24' };
const colorOf = c => CAT_COLORS[c] || '#60A5FA';
const initials = n => (String(n || '').split(/\s+/).map(w => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase()) || 'TD';

let S = { name: "TERP'S DRIVE IDF", tagline: 'Livraison Premium · Île-de-France', whatsapp: '', telegram: '', marquee: '',
  open: 10, close: 2, dmin: 80, dfee: 8, pfee: 12, faq: [], logo: '', adminIds: [], bot: {}, products: [] };
let cart = load('td_cart', []);
let cat = 'TOUT', editId = null, mode = 'meetup', taps = 0, tapT = null;
if (tg) { tg.ready(); tg.expand(); try { tg.setHeaderColor('#0A0A0F'); } catch (e) {} }

/* ---------- UI commune ---------- */
function toast(title, msg) {
  const t = document.createElement('div');
  t.className = 'toast ' + (title.indexOf('❌') === 0 ? 'error' : 'success');
  t.innerHTML = '<div class="toast-title">' + esc(title) + '</div>' + (msg ? '<div class="toast-msg">' + esc(msg) + '</div>' : '');
  $('toasts').appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, 2800);
}
function haptic(s) { try { tg && tg.HapticFeedback && tg.HapticFeedback.impactOccurred(s || 'light'); } catch (e) {} }
function openPage(id) { document.querySelectorAll('.modal-page').forEach(p => p.classList.remove('open')); $(id).classList.add('open'); haptic(); }
function closePage(id) { $(id).classList.remove('open'); haptic(); }
function setNav(el) { document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active')); if (el) el.classList.add('active'); }

/* ---------- boutique ---------- */
const priceOf = p => (p.tiers && p.tiers[0]) ? p.tiers[0].p : 0;
function mediaHtml(p) {
  if (p.image) return '<img src="' + esc(p.image) + '" alt="" loading="lazy">';
  if (p.video) return '<video src="' + esc(p.video) + '" autoplay muted loop playsinline preload="auto"></video>';
  return '<div class="ph">📦</div>';
}
function cardHtml(p) {
  const out = p.stock === 'out';
  return '<div class="pcard card-visible" data-act="openProduct" data-pid="' + esc(p.id) + '" style="--card-accent:' + colorOf(p.cat) + '">' +
    '<div class="pcard-media loaded">' + mediaHtml(p) + '<div class="pcard-cat-pill">' + esc(p.cat || '—') + '</div>' +
    (out ? '<div class="pcard-stock-tag pst-out">⛔ ÉPUISÉ</div>' : '<div class="pcard-stock-tag pst-high">✅ DISPO</div>') + '</div>' +
    '<div class="pcard-info"><div class="pcard-tag">' + esc(p.cat || '') + '</div><div class="pcard-name">' + esc(p.name) + '</div>' +
    '<div class="pcard-footer"><div><span class="pcard-price">' + (p.tiers && p.tiers.length ? 'dès ' + priceOf(p) + '€' : '') + '</span></div>' +
    '<div class="pcard-cta">+</div></div></div></div>';
}
function applyTheme() {
  const t = S.theme || {}, r = document.documentElement.style;
  if (t.accent) { r.setProperty('--accent', t.accent); r.setProperty('--accent2', t.accent); }
  if (t.gold) { r.setProperty('--gold', t.gold); }
  const colorOn = t.bgOn !== false;
  if (t.bg) r.setProperty('--bg', t.bg);
  if (colorOn || !t.bgImage) {
    document.body.style.background = t.bg || '';
    document.documentElement.style.background = '';
  } else {
    document.body.style.background = 'transparent';
    document.documentElement.style.background = '#000';
  }
  applyBg(t);
  const meta = document.querySelector('meta[name="theme-color"]'); if (meta && t.bg) meta.content = t.bg;
}
function ensureBgStyle() {
  if ($('bg-style')) return;
  const s = document.createElement('style'); s.id = 'bg-style';
  s.textContent = 'body.has-bg .pcard{background:rgba(17,17,24,.72)!important;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}' +
    'body.has-bg .tab{background:rgba(28,28,38,.7)!important}' +
    'body.has-bg .header{background:rgba(10,10,15,.55)!important}' +
    'body.has-bg .status-bar,body.has-bg .marquee-wrap{background:rgba(10,10,15,.45)}' +
    'body.has-bg .nav{background:rgba(10,10,15,.8)!important}' +
    'body.has-bg .faq-item,body.has-bg .sv-info-guar-card{background:rgba(17,17,24,.72)!important}' +
    'body.has-bg::before,body.has-bg::after,#mp-grid-bg{display:none!important}';
  document.head.appendChild(s);
}
function applyBg(t) {
  ensureBgStyle();
  document.body.classList.toggle('has-bg', !!t.bgImage);
  let el = $('bg-img');
  if (!el) { el = document.createElement('div'); el.id = 'bg-img'; document.body.insertBefore(el, document.body.firstChild); }
  if (!t.bgImage) { el.style.display = 'none'; return; }
  const url = String(t.bgImage).trim().replace(/"/g, '');
  const blur = Number(t.blur) >= 0 ? Number(t.blur) : 12;
  el.style.cssText = 'display:block;position:fixed;top:-40px;left:-40px;right:-40px;bottom:-40px;z-index:-1;pointer-events:none;' +
    'background-image:url("' + url + '");background-size:cover;background-position:center;background-repeat:no-repeat;' +
    'filter:blur(' + blur + 'px) brightness(0.55);';
  if (!window._bgChecked || window._bgChecked !== url) {
    window._bgChecked = url;
    const im = new Image();
    im.onerror = function () { toast('❌ Fond introuvable', 'Le lien doit être une image directe (.jpg / .png)'); };
    im.src = url;
  }
}
function render() {
  applyTheme();
  document.title = S.name;
  $('hdr-title').innerHTML = esc(S.name).replace(/ IDF$/, ' <span>IDF</span>');
  $('hdr-sub').textContent = S.tagline || '';
  const sp = $('splash-tag'); if (sp) sp.textContent = S.tagline || '';
  $('info-title').textContent = S.name;
  const logoImg = S.logo ? '<img src="' + esc(S.logo) + '" alt="">' : null;
  $('hdr-logo').innerHTML = logoImg || '<span class="mono">' + esc(initials(S.name)) + '</span>';
  const sl = $('splash-logo'); if (sl) sl.innerHTML = logoImg || '<span class="splash-mono">' + esc(initials(S.name)) + '</span>';
  // bandeau défilant
  const m = esc(S.marquee || '');
  $('marquee').innerHTML = m ? [m, m].map(t => '<span class="marquee-item">' + t + '</span><span class="marquee-dot"></span>').join('') : '';
  $('marquee').parentElement.hidden = !m;
  // statut horaires (gère les horaires qui passent minuit)
  const h = new Date().getHours() + new Date().getMinutes() / 60;
  const open = S.open > S.close ? (h >= S.open || h < S.close) : (h >= S.open && h < S.close);
  $('status-dot').className = 'status-dot ' + (open ? 'on' : 'off');
  $('status-text').textContent = open ? 'ACTIF' : 'FERMÉ';
  $('status-text').style.color = open ? '#34D399' : '#F87171';
  $('status-hours').innerHTML = 'Horaires <strong>' + String(S.open).padStart(2, '0') + 'H – ' + String(S.close).padStart(2, '0') + 'H</strong>';
  // onglets catégories
  const cats = [...new Set(S.products.map(p => p.cat).filter(Boolean))];
  if (cat !== 'TOUT' && cats.indexOf(cat) < 0) cat = 'TOUT';
  $('tabs').innerHTML = S.products.length ? ['TOUT'].concat(cats).map(c => '<button class="tab' + (c === cat ? ' active' : '') + '" data-act="cat" data-c="' + esc(c) + '">' + esc(c) + ' <span class="tab-count">' + (c === 'TOUT' ? S.products.length : S.products.filter(p => p.cat === c).length) + '</span></button>').join('') : '';
  // grille
  if (!S.products.length) {
    $('shop-grid').innerHTML = '<div class="empty-state"><b>Boutique en préparation</b>Les produits arrivent très vite.</div>';
  } else {
    const groups = cat === 'TOUT' ? cats.concat(S.products.some(p => !p.cat) ? [''] : []) : [cat];
    $('shop-grid').innerHTML = groups.map(g => {
      const items = S.products.filter(p => (p.cat || '') === g);
      if (!items.length) return '';
      return '<div class="shop-section"><div class="section-label"><span class="section-label-text" style="color:' + colorOf(g) + '">' + esc(g || 'AUTRES') +
        '</span><div class="section-label-line"></div><span class="section-label-count">' + items.length + '</span></div><div class="products-list">' + items.map(cardHtml).join('') + '</div></div>';
    }).join('');
  }
  $('btn-tg').hidden = !S.telegram;
  $('faq-list').innerHTML = (S.faq || []).map(f => '<div class="faq-item"><div class="faq-q" data-act="faq"><span class="faq-q-text">' + esc(f.q) + '</span><span class="faq-arrow">▼</span></div><div class="faq-a"><p class="faq-a-text">' + esc(f.a) + '</p></div></div>').join('');
  cartUI();
}

/* ---------- fiche produit ---------- */
function openProduct(id) {
  const p = S.products.find(x => x.id === id); if (!p) return;
  const media = p.video ? '<video src="' + esc(p.video) + '"' + (p.image ? ' poster="' + esc(p.image) + '"' : '') + ' controls playsinline></video>'
    : p.image ? '<img src="' + esc(p.image) + '" alt="">' : '<div class="ph">📦</div>';
  $('pm-body').innerHTML = '<div class="pm-media">' + media + '</div>' +
    '<div style="padding:14px"><div class="pm-tag" style="color:' + colorOf(p.cat) + '">' + esc(p.cat || '') + '</div>' +
    '<div style="color:var(--cream);font-family:Montserrat,sans-serif;font-size:1.15rem;font-weight:800;margin:4px 0 8px">' + esc(p.name) + '</div>' +
    '<p class="modal-desc pm-desc" style="padding:0;margin-bottom:14px">' + esc(p.desc || '') + '</p>' +
    (p.stock === 'out' ? '<div class="pm-out">⛔ Actuellement épuisé</div>' :
      '<div class="modal-section-title" style="padding:0 0 8px">QUANTITÉ</div><div class="tiers-grid" style="padding:0">' +
      (p.tiers || []).map((t, i) => '<button class="tier-btn" data-act="addTier" data-pid="' + esc(p.id) + '" data-i="' + i + '"><div class="tier-w">' + esc(t.w) + '</div><div class="tier-price">' + t.p + '€</div></button>').join('') + '</div>') +
    '</div>';
  $('product-overlay').classList.add('open'); $('product-sheet').classList.add('open'); haptic();
}
function closeProduct() { $('product-overlay').classList.remove('open'); $('product-sheet').classList.remove('open'); }

/* ---------- panier ---------- */
const subtotal = () => cart.reduce((a, c) => a + c.p * c.q, 0);
const itemCount = () => cart.reduce((a, c) => a + c.q, 0);
function addTier(id, i) {
  const p = S.products.find(x => x.id === id), t = p && p.tiers[i]; if (!t) return;
  const c = cart.find(x => x.id === id && x.w === t.w);
  if (c) c.q++; else cart.push({ id: id, n: p.name, w: t.w, p: t.p, q: 1 });
  save('td_cart', cart); cartUI(); closeProduct(); haptic('medium'); toast('Ajouté au panier', p.name + ' · ' + t.w);
}
function cartUI() { const n = itemCount(); $('cart-badge').textContent = n; $('cart-badge').style.display = n ? 'flex' : 'none'; }
function changeQty(i, d) { if (!cart[i]) return; cart[i].q += d; if (cart[i].q <= 0) cart.splice(i, 1); save('td_cart', cart); cartUI(); drawCart(); }
function fees() {
  if (mode === 'delivery') return subtotal() >= S.dmin ? 0 : S.dfee;
  if (mode === 'postal') return S.pfee;
  return 0;
}
function drawCart() {
  const has = cart.length > 0;
  $('cart-empty').hidden = has; $('cart-form').hidden = !has; $('cart-list').hidden = !has;
  if (!has) { $('cart-list').innerHTML = ''; return; }
  $('cart-list').innerHTML = cart.map((c, i) => '<div class="cart-line"><div class="cl-info"><div class="cl-name">' + esc(c.n) + '</div><div class="cl-sub">' + esc(c.w) + ' · ' + c.p + '€ l\'unité</div></div>' +
    '<div class="qty"><button data-act="qty" data-i="' + i + '" data-d="-1">−</button><span>' + c.q + '</span><button class="plus" data-act="qty" data-i="' + i + '" data-d="1">+</button></div></div>').join('');
  document.querySelectorAll('[data-mode]').forEach(el => el.classList.toggle('active', el.dataset.mode === mode));
  const addr = mode !== 'meetup';
  $('g-time').hidden = addr; $('g-addr').hidden = !addr;
  $('l-addr').textContent = mode === 'postal' ? 'ADRESSE POSTALE COMPLÈTE' : 'ADRESSE DE LIVRAISON';
  const s = subtotal(), f = fees();
  $('upsell-bar').hidden = mode !== 'delivery';
  if (mode === 'delivery') {
    $('upsell-fill').style.width = Math.min(100, s / Math.max(1, S.dmin) * 100) + '%';
    $('upsell-label').innerHTML = s >= S.dmin ? '🎉 Livraison <span>offerte</span> !' : 'Plus que <span>' + (S.dmin - s) + '€</span> pour la livraison offerte';
  }
  $('recap').innerHTML = '<div class="recap-row"><span>Sous-total</span><span>' + s + '€</span></div>' +
    (mode !== 'meetup' ? '<div class="recap-row"><span>Frais</span><span>' + (f ? '+' + f + '€' : 'offerts') + '</span></div>' : '') +
    '<div class="recap-row total"><span>TOTAL</span><span>' + (s + f) + '€</span></div>';
}
function setMode(m) { mode = m; drawCart(); haptic(); }
function openCart() { openPage('cart-page'); drawCart(); }

/* ---------- WhatsApp / Telegram ---------- */
function openWa(text) {
  const wa = String(S.whatsapp || '').replace(/\D/g, '');
  if (!wa) { toast('❌ WhatsApp non configuré', 'Renseigne le numéro dans le dashboard'); return false; }
  const url = 'https://wa.me/' + wa + (text ? '?text=' + encodeURIComponent(text) : '');
  if (tg && tg.openLink) tg.openLink(url); else window.open(url, '_blank');
  return true;
}
function contact() { openWa('Bonjour ' + S.name + ' !'); }
function telegram() {
  if (!S.telegram) return;
  if (tg && tg.openTelegramLink && /t\.me/.test(S.telegram)) tg.openTelegramLink(S.telegram); else window.open(S.telegram, '_blank');
}
function submitOrder() {
  const contactV = $('f-contact').value.trim(), addr = $('f-addr').value.trim(), time = $('f-time').value.trim(), note = $('f-note').value.trim();
  if (!contactV) return toast('❌ Contact requis', 'Ton pseudo ou ton numéro WhatsApp');
  if (mode === 'meetup' && !time) return toast('❌ Heure requise', "Indique ton heure de passage");
  if (mode !== 'meetup' && !addr) return toast('❌ Adresse requise', "Indique l'adresse complète");
  const s = subtotal(), f = fees();
  const modeLabel = { meetup: 'MEET-UP', delivery: 'LIVRAISON IDF', postal: 'POSTAL' }[mode];
  const lines = ['🛒 COMMANDE ' + S.name, ''].concat(cart.map((c, i) => (i + 1) + '. ' + c.n + ' — ' + c.w + ' x' + c.q + ' = ' + (c.p * c.q) + '€'),
    ['', 'Sous-total: ' + s + '€'], f ? ['Frais: ' + f + '€'] : [], ['TOTAL: ' + (s + f) + '€', '', 'Mode: ' + modeLabel,
    mode === 'meetup' ? 'Heure: ' + time : 'Adresse: ' + addr, 'Contact: ' + contactV]);
  if (note) lines.push('Note: ' + note);
  const u = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
  if (u) lines.push('Telegram: ' + (u.username ? '@' + u.username : u.id));
  if (!openWa(lines.join('\n'))) return;
  const orders = load('td_orders', []);
  orders.unshift({ date: new Date().toISOString(), total: s + f, items: cart.map(c => c.n + ' ' + c.w + ' x' + c.q) });
  save('td_orders', orders.slice(0, 30));
  cart = []; save('td_cart', cart); cartUI();
  ['f-contact', 'f-addr', 'f-time', 'f-note'].forEach(i => $(i).value = '');
  closePage('cart-page'); toast('Commande prête ✓', 'Finalise-la sur WhatsApp');
}

/* ---------- compte ---------- */
function openAccount() {
  openPage('account-page');
  const u = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
  const orders = load('td_orders', []), n = orders.length;
  const grade = n >= 10 ? 'VIP BOSS' : n >= 3 ? 'INITIÉ' : 'NOUVEAU';
  $('acc-av').textContent = u ? initials(u.first_name || '?') : '?';
  $('acc-name').textContent = u ? (u.first_name || 'Client') + (u.username ? ' · @' + u.username : '') : 'Invité';
  $('acc-grade').innerHTML = '<span style="font-size:0.7rem;font-weight:700;color:var(--accent2)">' + (n >= 10 ? '👑 ' : n >= 3 ? '🥈 ' : '🥉 ') + grade + '</span>';
  $('acc-code').textContent = u ? 'ID Telegram : ' + u.id : '';
  $('acc-orders').textContent = n;
  $('acc-next').textContent = n >= 10 ? 'VIP BOSS ✓' : n >= 3 ? 'VIP BOSS dans ' + (10 - n) : 'INITIÉ dans ' + (3 - n);
  $('acc-history').innerHTML = orders.length ? orders.map(o => '<div class="order-card"><div class="order-card-header"><div class="order-card-date">' +
    new Date(o.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + '</div><span class="order-status-pill osp-done">✓ Envoyée</span></div><div class="order-card-items">' +
    o.items.map(esc).join('<br>') + '</div><div class="order-card-total">' + o.total + '€</div></div>').join('')
    : '<p style="font-size:0.7rem;color:var(--muted2);text-align:center;padding:11px 0">Aucune commande encore</p>';
}

/* ---------- GitHub (dashboard) ---------- */
const G = () => load('td_gh', {});
async function gh(path, o) {
  o = o || {}; const g = G();
  const r = await fetch('https://api.github.com/repos/' + g.owner + '/' + g.repo + '/contents/' + path + (o.q || ''), {
    method: o.method || 'GET', headers: { Authorization: 'Bearer ' + g.token, Accept: 'application/vnd.github+json' }, body: o.body });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.message || ('Erreur ' + r.status));
  return j;
}
async function put(path, b64, msg) {
  const g = G(); let sha;
  try { sha = (await gh(path, { q: '?ref=' + encodeURIComponent(g.branch || 'main') })).sha; } catch (e) {}
  return gh(path, { method: 'PUT', body: JSON.stringify({ message: msg, content: b64, branch: g.branch || 'main', sha: sha }) });
}
const toB64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
async function upload(file) {
  if (file.size > 40e6) throw new Error('Fichier > 40 Mo : colle un lien plutôt');
  const b64 = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = ko; r.readAsDataURL(file); });
  const path = 'media/' + Date.now() + '-' + file.name.replace(/[^\w.-]/g, '_');
  await put(path, b64, 'media: ' + file.name);
  return path;
}
async function push(next) {
  const g = G();
  if (!g.token || !g.owner || !g.repo) throw new Error('Connexion GitHub manquante (onglet 🔑 GitHub)');
  await put('data/shop.json', toB64(new TextEncoder().encode(JSON.stringify(next, null, 1))), 'Mise à jour boutique');
  S = next; save('td_shop', S); render(); drawAdmin();
}
async function busy(btn, fn) {
  const t = btn.textContent; btn.disabled = true; btn.textContent = '⏳ …';
  try { await fn(); toast('✅ Publié', 'En ligne dans ~1 minute'); }
  catch (e) { toast('❌ ' + e.message); }
  btn.disabled = false; btn.textContent = t;
}

/* ---------- dashboard ---------- */
function fillAdmin() {
  const g = G();
  $('g-owner').value = g.owner || ''; $('g-repo').value = g.repo || ''; $('g-branch').value = g.branch || 'main'; $('g-token').value = g.token || '';
  $('s-name').value = S.name; $('s-tagline').value = S.tagline || ''; $('s-wa').value = S.whatsapp || ''; $('s-tg').value = S.telegram || '';
  $('s-bgimg').value = (S.theme && S.theme.bgImage) || ''; $('s-blur').value = (S.theme && S.theme.blur != null) ? S.theme.blur : 12;
  $('t-bgon').checked = !(S.theme && S.theme.bgOn === false);
  $('t-accent').value = (S.theme && S.theme.accent) || '#3b82ff'; $('t-gold').value = (S.theme && S.theme.gold) || '#c9a84c'; $('t-bg').value = (S.theme && S.theme.bg) || '#0a0a0f';
  $('s-marquee').value = S.marquee || ''; $('s-open').value = S.open; $('s-close').value = S.close;
  $('s-dmin').value = S.dmin; $('s-dfee').value = S.dfee; $('s-pfee').value = S.pfee; $('s-logo').value = S.logo || '';
  $('s-faq').value = (S.faq || []).map(f => f.q + ' | ' + f.a).join('\n'); $('s-admins').value = (S.adminIds || []).join(',');
  const b = S.bot || {}; $('b-text').value = b.text || ''; $('b-shop').value = b.shopLabel || '';
  $('b-btns').value = (b.buttons || []).map(x => x.label + ' | ' + x.url).join('\n');
  $('admin-id-badge').textContent = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) ? 'ID ' + tg.initDataUnsafe.user.id : 'Web';
  drawAdmin();
}
function openAdmin() { fillAdmin(); openPage('admin-page'); }
function adminTab(el) {
  const i = +el.dataset.tab;
  document.querySelectorAll('.admin-tab').forEach((t, k) => t.classList.toggle('active', k === i));
  document.querySelectorAll('.admin-panel').forEach((p, k) => p.classList.toggle('active', k === i));
  haptic();
}
async function saveSettings(btn) {
  await busy(btn, async () => {
    const n = Object.assign({}, S, {
      name: $('s-name').value.trim() || S.name, tagline: $('s-tagline').value.trim(), whatsapp: $('s-wa').value.replace(/\D/g, ''),
      telegram: $('s-tg').value.trim(), marquee: $('s-marquee').value.trim(), open: +$('s-open').value || 0, close: +$('s-close').value || 0,
      dmin: +$('s-dmin').value || 0, dfee: +$('s-dfee').value || 0, pfee: +$('s-pfee').value || 0, logo: $('s-logo').value.trim(),
      faq: $('s-faq').value.split('\n').map(l => l.split('|')).filter(a => a.length > 1 && a[0].trim())
        .map(a => ({ q: a[0].trim(), a: a.slice(1).join('|').trim() })),
      theme: { accent: $('t-accent').value, gold: $('t-gold').value, bg: $('t-bg').value,
        bgOn: $('t-bgon').checked, bgImage: $('s-bgimg').value.trim(), blur: Math.max(0, Math.min(30, +$('s-blur').value || 0)) },
      adminIds: $('s-admins').value.split(',').map(x => x.trim()).filter(Boolean) });
    const f = $('s-logof').files[0]; if (f) n.logo = await upload(f);
    const fb = $('s-bgf').files[0]; if (fb) n.theme.bgImage = await upload(fb);
    await push(n); $('s-logof').value = ''; $('s-bgf').value = '';
  });
}
async function saveProduct(btn) {
  await busy(btn, async () => {
    const name = $('p-name').value.trim(); if (!name) throw new Error('Nom requis');
    const tiers = $('p-tiers').value.split('\n').map(l => l.split('=')).filter(a => a.length > 1 && a[0].trim() && !isNaN(parseFloat(a[1])))
      .map(a => ({ w: a[0].trim(), p: parseFloat(a[1]) }));
    let image = $('p-img').value.trim(), video = $('p-vid').value.trim();
    const fi = $('p-imgf').files[0], fv = $('p-vidf').files[0];
    if (fi) image = await upload(fi);
    if (fv) video = await upload(fv);
    const p = { id: editId || 'p' + Date.now().toString(36), name: name, cat: $('p-cat').value.trim().toUpperCase(),
      desc: $('p-desc').value.trim(), image: image, video: video, tiers: tiers, stock: $('p-stock').value };
    await push(Object.assign({}, S, { products: editId ? S.products.map(x => x.id === editId ? p : x) : S.products.concat([p]) }));
    resetProduct();
  });
}
function resetProduct() {
  editId = null;
  ['p-name', 'p-cat', 'p-desc', 'p-tiers', 'p-img', 'p-vid', 'p-imgf', 'p-vidf'].forEach(i => $(i).value = '');
  $('p-stock').value = 'in'; $('p-title').textContent = '➕ NOUVEAU PRODUIT';
}
function editProduct(id) {
  const p = S.products.find(x => x.id === id); if (!p) return;
  editId = id; $('p-name').value = p.name; $('p-cat').value = p.cat || ''; $('p-desc').value = p.desc || '';
  $('p-tiers').value = (p.tiers || []).map(t => t.w + ' = ' + t.p).join('\n');
  $('p-img').value = p.image || ''; $('p-vid').value = p.video || ''; $('p-stock').value = p.stock || 'in';
  $('p-title').textContent = '✏️ MODIFIER : ' + p.name;
  $('p-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function deleteProduct(id, btn) {
  const p = S.products.find(x => x.id === id); if (!p) return;
  if (!confirm('Supprimer « ' + p.name + ' » ?')) return;
  busy(btn, () => push(Object.assign({}, S, { products: S.products.filter(x => x.id !== id) })));
}
function drawAdmin() {
  $('a-list').innerHTML = S.products.length ? S.products.map(p => '<div class="adm-row"><div style="flex:1;min-width:0"><div class="n">' + esc(p.name) +
    '</div><div class="s">' + esc(p.cat || '—') + ' · ' + (p.stock === 'out' ? 'épuisé' : 'dispo') + '</div></div>' +
    '<button class="adm-btn-small" data-act="editP" data-pid="' + esc(p.id) + '">✏️</button> <button class="adm-btn-small red" data-act="delP" data-pid="' + esc(p.id) + '">🗑</button></div>').join('')
    : '<p class="adm-hint" style="text-align:center;padding:14px">Aucun produit. Ajoute-le ci-dessus.</p>';
}
function rawUrl() {
  const g = G();
  return 'https://raw.githubusercontent.com/' + g.owner + '/' + g.repo + '/' + (g.branch || 'main') + '/data/shop.json';
}
async function readRemote() {
  const r = await fetch(rawUrl() + '?t=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error('GitHub ' + r.status + (r.status === 404 ? ' (repo privé ou nom incorrect)' : ''));
  return r.json();
}
async function verifyBot(expected) {
  try {
    const remote = await readRemote();
    return JSON.stringify(remote.bot || {}) === JSON.stringify(expected) ? 'ok' : 'different';
  } catch (e) { return 'erreur : ' + e.message; }
}
async function saveBot(btn) {
  await busy(btn, async () => {
    const buttons = $('b-btns').value.split('\n').map(l => { const i = l.indexOf('|'); return i < 0 ? null : { label: l.slice(0, i).trim(), url: l.slice(i + 1).trim() }; })
      .filter(b => b && b.label && /^(https?|tg):\/\//.test(b.url));
    const bot = { text: $('b-text').value.trim(), shopLabel: $('b-shop').value.trim(), buttons: buttons };
    await push(Object.assign({}, S, { bot: bot }));
    const v = await verifyBot(bot);
    diag('Bot publié. Vérification GitHub : ' + (v === 'ok' ? '✅ identique' : '⚠️ ' + v));
  });
}
async function diag(msg) {
  const box = $('diag');
  const lines = [];
  if (msg) lines.push(msg);
  try {
    const remote = await readRemote();
    lines.push('GitHub → texte : « ' + ((remote.bot || {}).text || '(vide)') + ' » · boutons : ' + ((remote.bot || {}).buttons || []).length);
    lines.push('GitHub → fond : ' + ((remote.theme || {}).bgImage || '(aucun)'));
  } catch (e) { lines.push('GitHub : ' + e.message); }
  try {
    const r = await fetch('bot/status?t=' + Date.now(), { cache: 'no-store' });
    const j = await r.json();
    lines.push('Worker → source : ' + j.source + ' · texte : « ' + (j.text || '(vide)') + ' » · boutons : ' + j.buttons + ' · version ' + j.version);
  } catch (e) { lines.push('Worker : ' + e.message); }
  if (box) box.innerHTML = lines.map(l => '<div style="margin-bottom:6px">' + esc(l) + '</div>').join('');
}
function saveGh() {
  save('td_gh', { owner: $('g-owner').value.trim(), repo: $('g-repo').value.trim(), branch: $('g-branch').value.trim() || 'main', token: $('g-token').value.trim() });
  toast('Connexion enregistrée');
}

/* ---------- actions (délégation d'événements) ---------- */
const ACT = {
  home(el) { setNav(el); closeProduct(); document.querySelectorAll('.modal-page').forEach(p => p.classList.remove('open')); window.scrollTo({ top: 0, behavior: 'smooth' }); },
  openInfos(el) { setNav(el); openPage('infos-page'); },
  openCart(el) { setNav(el); openCart(); },
  openAccount(el) { if (el.classList.contains('nav-btn')) setNav(el); openAccount(); },
  openAdmin() { openAdmin(); },
  openProduct(el) { openProduct(el.dataset.pid); },
  closeProduct() { closeProduct(); },
  close(el) { closePage(el.dataset.page); },
  cat(el) { cat = el.dataset.c; render(); haptic(); },
  addTier(el) { addTier(el.dataset.pid, +el.dataset.i); },
  qty(el) { changeQty(+el.dataset.i, +el.dataset.d); },
  mode(el) { setMode(el.dataset.mode); },
  submitOrder() { submitOrder(); },
  contact() { contact(); },
  telegram() { telegram(); },
  faq(el) { el.parentElement.classList.toggle('open'); haptic(); },
  adminTab(el) { adminTab(el); },
  saveSettings(el) { saveSettings(el); },
  saveProduct(el) { saveProduct(el); },
  resetProduct() { resetProduct(); },
  editP(el) { editProduct(el.dataset.pid); },
  delP(el) { deleteProduct(el.dataset.pid, el); },
  saveBot(el) { saveBot(el); },
  diag() { diag(''); },
  saveGh() { saveGh(); }
};
document.addEventListener('click', function (e) {
  const el = e.target.closest('[data-act]');
  if (el && ACT[el.dataset.act]) { ACT[el.dataset.act](el); }
});
$('brand').addEventListener('click', function () {
  clearTimeout(tapT);
  if (++taps >= 7) { taps = 0; $('admin-icon-btn').hidden = false; toast('Mode admin activé'); }
  tapT = setTimeout(function () { taps = 0; }, 1500);
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') { closeProduct(); document.querySelectorAll('.modal-page').forEach(p => p.classList.remove('open')); }
});

/* ---------- démarrage ---------- */
async function boot() {
  setTimeout(function () { $('splash').classList.add('exit'); }, 1400);
  setTimeout(function () { if ($('splash')) $('splash').remove(); }, 2100);
  const cached = load('td_shop', null); if (cached) S = Object.assign({}, S, cached);
  try {
    const r = await fetch('data/shop.json?t=' + Date.now(), { cache: 'no-store' });
    if (r.ok) { S = Object.assign({}, S, await r.json()); save('td_shop', S); }
  } catch (e) {}
  S.products = S.products || []; S.adminIds = S.adminIds || []; S.faq = S.faq || [];
  render();
  const u = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
  const isAdmin = u && S.adminIds.map(String).indexOf(String(u.id)) >= 0;
  if (location.hash === '#admin' || isAdmin) $('admin-icon-btn').hidden = false;
  if (location.hash === '#admin') openAdmin();
  setInterval(render, 60000);
}
boot();
