# CLAUDE.md — Kebetube

Guide de référence pour les agents IA travaillant sur ce dépôt **public** (`Sunugaal/kebetube`).

## Règles non négociables
- **Dépôt public (open-source)** : ne jamais committer ni mentionner dans le code, les commentaires ou la doc des secrets, tokens, mots de passe, IPs de serveurs privés, identifiants internes ou URLs d'administration privées.
- **Conformité CGU plateformes** : intégrer les vidéos via les lecteurs officiels (`youtube-nocookie`, lecteur TikTok) et oEmbed uniquement. Ne jamais réhéberger ni télécharger les flux vidéo (`yt-dlp` ou scraping interdits). **Seule exception, décidée le 2 décembre 2026 :** le workflow n8n `kebetube-collecte-tiktok` lit des métadonnées TikTok (lien, légende, compteurs) via Apify, sur le plan gratuit et avec un plafond de 0,50 $ par passage. Aucune vidéo n'est téléchargée. Un TikTok n'est publié automatiquement que si un curateur a déjà publié à la main une vidéo du même créateur (pseudo du lien lu par Apify) ; le reste arrive en `pending`. Toute autre extension du scraping demande l'accord du propriétaire. Seules les miniatures TikTok (URLs signées éphémères) sont mises en cache (stockage S3/Garage ou `public/thumbnails/`).
- **Curation humaine d'abord** : « Tout le monde propose, personne ne publie directement ». Les envois publics (`/app/proposer`, `/api/submissions`) créent des vidéos en statut `pending`. **Seule exception, décidée le 3 décembre 2026 :** la collecte YouTube publie directement les vidéos les plus sûres (confirmées par une autre source ou dans le top 20 des tendances YouTube Sénégal, moins de 7 jours, pas en langue étrangère), 6 par jour au plus, jamais une vidéo rejetée ou masquée par un curateur. TikTok seulement pour un créateur déjà validé à la main. Le reste attend un curateur ; une vidéo collectée en attente depuis plus de 72 h est rejetée. Détails dans `docs/phase3-collecte.md`. **Tendances automatiques, décidées le même jour :** un sujet confirmé par 5 sources au moins devient une tendance publiée, rédigée par une IA (modèles OpenRouter gratuits, puis Ollama du VPS) et vérifiée par l'app (charte, noms et chiffres présents dans les sources, 3 par jour au plus). Le statut de toutes les tendances suit leurs sources. Détails dans `docs/prd-tendances-auto.md`. **Charte V2 « actualité neutre » (même jour) :** un sujet sensible (politique, justice, armée, migration, drames, religion) n'est jamais publié sans curateur, ni vidéo ni tendance ; l'interdit est écarté. Détails dans `docs/proposition-charte-actualite.md`.
- **Vie privée** : aucun compte utilisateur requis, aucune IP stockée en clair (identifiant technique anonyme haché `kt_did` via HMAC uniquement).
- **Travail multi-agents** :
  - Travailler sur une branche dédiée (`feat/...`, `fix/...`, `docs/...`), jamais deux agents en parallèle sur `main`.
  - Toute évolution majeure passe d'abord par une mise à jour de `docs/PRD.md` (ou une issue/PR documentée).
  - Avant tout `push` vers `main` (auto-déployé en production), exécuter : `npm run lint`, `npm run typecheck`, `npm test` et `npm run build`.

## Architecture
- **Stack** : Next.js 16 (App Router, `output: "standalone"`), React 19, TypeScript, Tailwind CSS v4, Vitest, PostgreSQL (`pg`), S3 compatible Garage (`@aws-sdk/client-s3`).
- **Couche d'accès données unique** : `src/lib/data.ts` est le seul module qui lit et écrit les données.
  - Si `DATABASE_URL` est défini → PostgreSQL (`src/lib/db.ts` crée le schéma idempotent `trends`, `videos`, `video_trends`, `reactions`, `reports`, `search_logs`, `confirmed_topics` et importe les données de départ si les tables sont vides).
  - Si `DATABASE_URL` est absent → repli automatique sur `src/data/trends.json` et `src/data/videos.json` (pratique en dev local et pour les tests unitaires `npm test`).
- **Stockage miniatures TikTok** : `src/lib/storage.ts` + route `GET /api/thumbnails/[key]` (utilise `forcePathStyle: true` pour Garage/S3).
- **Routes principales** :
  - Pages publiques : `/`, `/app`, `/app/tendances`, `/app/tendances/[slug]`, `/app/video/[id]`, `/app/recherche`, `/app/createurs`, `/app/proposer`, `/veille` (privée, `CURATOR_PASSWORD`), `/privacy`, `/terms`.
  - API publique : `/api/health`, `/api/submissions`, `/api/reactions`, `/api/reports`, `/api/card/trend/[slug]`, `/api/thumbnails/[key]`.
  - API protégée par clé (`KEBETUBE_API_KEY`, pour n8n) : `POST /api/ingest/video`, `PATCH /api/ingest/video/[id]`, `GET /api/ingest/queue`, `GET`/`POST /api/ingest/topics`, `PATCH /api/ingest/topics/[id]`.
- **Open Graph & WhatsApp** : `src/lib/og.tsx` génère les aperçus `opengraph-image` (1200×630) et la carte statut WhatsApp verticale (`/api/card/trend/[slug]`, 1080×1920). Contrainte Satori : chaque `<div>` contenant plusieurs enfants ou expressions mixtes doit avoir `display: 'flex'`.

## Commandes utiles
```bash
npm run dev          # Serveur local (repli JSON si DATABASE_URL absent)
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm test             # Vitest (tests unitaires hors DB)
npm run build        # Build Next.js standalone
docker compose up -d --build   # Stack locale complète Next.js + PostgreSQL 17
```

## Variables d'environnement
Voir `.env.example` (ne jamais modifier `.gitignore` pour committer un fichier `.env` réel).
