#!/usr/bin/env bash
# Publica la web en Cloudflare: https://zorrademoniometro.rappul.boo (Worker «zorrademoniometro», ver wrangler.jsonc).
# Uso: bash deploy-cloudflare.sh   (necesita «npx wrangler login» hecho, o CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID)
set -euo pipefail
cd "$(dirname "$0")"
rm -rf dist && mkdir dist
cp index.html caza.html caza.js extras.html diplomas.js red.js cripto.js sonidos.js sensores.js jsqr.js LICENSE-jsqr.txt qrcode.js sw.js manifest.webmanifest icon.svg icon-192.png icon-512.png apple-touch-icon.png _headers dist/
npx -y wrangler deploy
