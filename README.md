# TERP'S DRIVE IDF

Un seul repo, un seul déploiement Cloudflare Pages : la boutique, le dashboard et le bot.

## Mise en ligne (5 minutes)
1. **Cloudflare** → Workers & Pages → **Create** → **Pages** → **Connect to Git** → ce repo.
2. Framework : **None**. Build command : **vide**. Output directory : **vide**. → **Save and Deploy**.
3. Ton site : `https://NOM.pages.dev` (note-le).
4. Pages → ton projet → **Settings** → **Variables and Secrets** → ajoute :
   - `BOT_TOKEN` (Secret) : token de @BotFather
   - `SECRET` (Secret) : une suite au hasard, ex. `terps2026xq7`
   → **Save**, puis **Retry deployment** (ou pousse un petit commit).
5. Active le bot (une seule fois, dans ton navigateur) :
   `https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=https://NOM.pages.dev/bot&secret_token=<SECRET>`
   → doit afficher `"ok":true`.
6. BotFather → Menu Button → `https://NOM.pages.dev/`.

## Personnaliser (dashboard, sans toucher au code)
Ouvre `https://NOM.pages.dev/#admin` → ⚙️ :
- 🔑 GitHub : compte, nom du repo, branche `main`, token (Contents : Read and write, ce repo seulement).
- 🏪 Boutique : nom, WhatsApp, horaires, livraison, FAQ, **logo**, **couleurs**.
- 📦 Produits : nom, catégorie, description, prix, photo, vidéo, stock.
- 🤖 Bot : message `/start` et boutons.

Chaque publication fait un commit. Le site se met à jour en 30 à 60 secondes.

## Test du bot
- Ouvre `https://NOM.pages.dev/bot` → doit afficher `TERP'S DRIVE bot OK`.
- Tape `/start` dans ton bot.

## Limites à connaître
- Vidéos : Pages refuse un fichier de plus de 25 Mo. Au-delà, colle un lien.
- Le token GitHub reste dans le navigateur où tu le saisis. Ne le mets jamais dans le repo.
