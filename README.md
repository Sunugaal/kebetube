# Kebetube 🇸🇳

Les vidéos YouTube et TikTok qui font parler le Sénégal et la diaspora, regroupées par **tendance**, avec le **contexte** culturel, et faciles à **partager sur WhatsApp**.

> Statut : **phase 2 déployée** (PostgreSQL, stockage S3/Garage pour les miniatures TikTok, propositions publiques, réactions, signalements, carte statut WhatsApp et API d'ingestion n8n).
> Les données de départ sont des exemples (`ex-*`) destinés à être remplacés via le studio curateur ou `/app/proposer`.

## Lancer en local

### Mode rapide (sans base de données)

```bash
npm install
npm run dev        # http://localhost:3000 (repli sur src/data/*.json)
```

### Mode complet (Next.js + PostgreSQL 17)

```bash
cp .env.example .env
docker compose up -d --build
```

Node ≥ 22.18 recommandé (l'image Docker de production utilise `node:22-alpine`).

| Script | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` / `npm start` | Build et serveur de production (*standalone*) |
| `npm test` | Tests unitaires (Vitest) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm run add-video -- <lien> …` | Ajoute une vidéo au jeu JSON initial (`src/data/videos.json`) |

`add-video` accepte `--titre "…"`. TikTok répond parfois sans titre, auteur ni miniature : l'auteur est alors lu dans le lien, l'image d'aperçu Kebetube sert de miniature, et `--titre` devient obligatoire si aucune légende n'est trouvée. Un lien TikTok n'est plus vérifié par oEmbed dans ce cas : l'ouvrir avant de publier.

## Fonctionnalités & Routes

| Route | Contenu |
| --- | --- |
| `/` | Page de présentation |
| `/app` | Tendances du moment + dernières vidéos filtrables |
| `/app/tendances`, `/app/tendances/[slug]` | Tendances ; page d'une tendance (contexte, hashtags, vidéos, partage, réactions, carte statut) |
| `/app/video/[id]` | Lecteur YouTube/TikTok au toucher, tendance(s) liée(s), réactions, signalement, partage |
| `/app/recherche?q=` | Recherche sans accents ni casse (titres, créateurs, hashtags, contexte) |
| `/app/createurs` | Créateurs présents dans le catalogue |
| `/app/proposer` | Formulaire public pour soumettre une vidéo (mise en file `pending` pour validation) |
| `/api/card/trend/[slug]?download=1` | Carte verticale PNG (1080×1920) prête pour les statuts WhatsApp |
| `/api/thumbnails/[key]` | Diffusion des miniatures TikTok mises en cache dans Garage S3 |
| `/api/ingest/video`, `/api/ingest/video/[id]` | API protégée par clé (`KEBETUBE_API_KEY`) pour l'ingestion et la modération n8n |
| `/api/health` | Vérification de santé (app + connexion PostgreSQL) |

## Déploiement (Coolify)

Le dépôt contient un `Dockerfile` (sortie Next.js *standalone*) et un `docker-compose.yml` pour le dev local.

1. **Application Next.js** : build pack **Dockerfile**, port exposé `3000`, healthcheck sur `/` ou `/api/health` (`127.0.0.1:3000`).
2. **Variable de build** : `SITE_URL` = URL publique (ex. `https://kebetube.dakhine.tech`), intégrée au build pour les aperçus Open Graph WhatsApp.
3. **Services compagnons (Phase 2)** :
   - **PostgreSQL** (`DATABASE_URL`) : le schéma (`trends`, `videos`, `video_trends`, `reactions`, `reports`, `search_logs`) est créé automatiquement de manière idempotente au démarrage (`src/lib/db.ts`).
   - **Garage S3** (`S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`) : stocke de manière persistante les miniatures TikTok.
   - **NocoDB** : back-office no-code connecté à PostgreSQL pour créer les tendances et valider les vidéos.
   - **n8n** (`N8N_MODERATION_WEBHOOK_URL`, `N8N_WEBHOOK_SECRET`) : notifications curateurs et modération.

Voir [`.env.example`](.env.example) pour la liste complète des variables d'environnement.

## Structure

```text
src/
  app/            routes pages + API routes
  components/     UI ; client : VideoPlayer, ShareButtons, FeedFilters, ReactionBar, SubmitVideoForm…
  lib/
    data.ts       seul endroit qui lit/écrit les données (Postgres si DATABASE_URL, sinon JSON)
    db.ts         pool Postgres, schéma idempotent et import initial
    storage.ts    client S3/Garage pour les miniatures TikTok
    embed.ts      reconnaissance des liens YouTube/TikTok, URLs de lecteur et d'oEmbed
    oembed.ts     résolution des liens courts et métadonnées oEmbed
    format.ts     libellés FR, dates relatives, normalisation pour la recherche
    og.tsx        images Open Graph (1200×630) et cartes statut WhatsApp (1080×1920)
  data/           videos.json, trends.json (jeu initial)
scripts/add-video.ts
```

## Décisions techniques

- **Couche de données unique (`src/lib/data.ts`)** : bascule transparente JSON ↔ PostgreSQL sans toucher aux composants de page.
- **Contexte par tendance** : les curateurs rédigent le contexte culturel par tendance (5 à 10 par semaine) plutôt que par vidéo.
- **Lecteur chargé au toucher** (miniature d'abord) : économie de données mobiles, pas de cookies YouTube/TikTok avant lecture. TikTok s'affiche en 9:16.
- **Aperçus WhatsApp légers** : images Open Graph générées à la volée, texte seul (sans dépendance réseau externe, < 150 Ko).
- **Confidentialité sans compte** : aucun stockage d'IP en clair ; cookie technique haché côté serveur (`kt_did`) pour limiter les doublons et le spam.

## Tendances automatiques et IA

Un sujet repéré par au moins 5 sources peut devenir une tendance publiée sans curateur ([PRD](docs/prd-tendances-auto.md)). Le statut de chaque tendance (montante, au pic, retombée) est aussi calculé seul.

- **L'app ne dépend d'aucun modèle.** Elle expose les sujets candidats (`GET /api/ingest/trends`) et reçoit des brouillons (`POST /api/ingest/trends`, clé `KEBETUBE_API_KEY`). N'importe quel client peut les écrire : script, workflow n8n, humain.
- **L'app vérifie chaque brouillon** : format, charte, noms et chiffres présents dans les titres des sources, doublon avec une tendance existante, plafond de 3 par jour. Un modèle ne fait que proposer.
- **Modèles gratuits uniquement.** Le déploiement de référence utilise des modèles **gratuits** d'OpenRouter (identifiants en `:free`) puis, en secours, un modèle local (Ollama, `qwen3.5:4b`). Aucun modèle payant n'est appelé ; en ajouter un est une décision du mainteneur, avec un plafond de dépense.
- **Sans IA**, la fonction reste utilisable : les tendances s'écrivent dans le back-office, et le statut automatique fonctionne sans modèle. Une rédaction sans modèle (gabarits à partir des titres) est envisagée.

## Contribuer (Open-Source)

Les contributions externes (code, UI mobile, recherche wolof, tests, signalements de bugs) sont les bienvenues ! Consultez [`CONTRIBUTING.md`](CONTRIBUTING.md) pour installer le projet, comprendre les règles d'architecture et soumettre une Pull Request.

Pour les agents IA intervenant sur le dépôt : voir [`CLAUDE.md`](CLAUDE.md) et [`AGENTS.md`](AGENTS.md).

Feuille de route complète : [`docs/PRD.md`](docs/PRD.md), [`docs/prd-collecte-x.md`](docs/prd-collecte-x.md) (collecte X et entrées branchables) et [`docs/sources-de-depart.md`](docs/sources-de-depart.md).
