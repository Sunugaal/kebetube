# Kebetube 🇸🇳

Les vidéos YouTube et TikTok qui font parler le Sénégal et la diaspora, regroupées par **tendance**, avec le **contexte** culturel, et faciles à **partager sur WhatsApp**.

> Statut : **phase 1** du PRD v0.2 (catalogue, tendances, partage, recherche simple).
> Les 12 vidéos et 5 tendances livrées sont des **exemples** sans source réelle : à remplacer avec `npm run add-video`.

## Lancer

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` / `npm start` | Build de production (pages pré-générées) |
| `npm test` | Tests unitaires (Vitest) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm run add-video -- <lien> …` | Ajoute une vidéo au catalogue (voir plus bas) |

Node ≥ 22.18 (le script `add-video` est exécuté directement en TypeScript par Node).

## Ajouter du contenu

**Une vidéo** (YouTube ou TikTok, liens courts acceptés) :

```bash
npm run add-video -- "https://www.tiktok.com/@compte/video/123…" --tendance challenge-sabar --categorie culture
```

- Titre, auteur et miniature sont remplis via **oEmbed** (gratuit, sans clé).
- `--tendance` peut être répété ; `--categorie` ∈ `musique, humour, culture, societe, sport, religion` ; `--note "…"` et `--titre "…"` facultatifs.
- Si TikTok répond sans titre ni miniature (cas observé), le script prend la légende de la vidéo comme titre (à relire, ou forcer avec `--titre`) et utilise l'image d'aperçu Kebetube comme miniature.
- Pour TikTok, la miniature est téléchargée dans `public/thumbnails/` (les URL de miniatures TikTok expirent).
- Committer `src/data/videos.json` (et `public/thumbnails/`) : le redéploiement publie la vidéo.

**Une tendance** : ajouter un objet dans `src/data/trends.json` (`slug`, `title`, `summary`, 2 à 4 points de `context`, `hashtags`, `status` = `montante | au-pic | retombee`, `category`, dates ISO). Le contexte s'écrit **par tendance**, pas par vidéo.

Pour retirer les exemples : supprimer les entrées `ex-*` de `videos.json` et les tendances d'exemple, puis retirer `picsum.photos` de `next.config.ts`.

## Routes

| Route | Contenu |
| --- | --- |
| `/` | Page de présentation |
| `/app` | Tendances du moment + dernières vidéos filtrables |
| `/app/tendances`, `/app/tendances/[slug]` | Tendances ; page d'une tendance (contexte, hashtags, vidéos, partage) |
| `/app/video/[id]` | Lecteur YouTube/TikTok, tendance(s) liée(s), « À voir aussi », partage |
| `/app/recherche?q=` | Recherche sans accents ni casse (titres, créateurs, hashtags, contexte) |
| `/app/createurs` | Créateurs présents dans le catalogue |

## Déploiement (Coolify)

Le dépôt contient un `Dockerfile` (sortie Next.js *standalone*) et un `docker-compose.yml`.

1. Dans Coolify : nouvelle ressource depuis ce dépôt GitHub, build pack **Dockerfile** (ou Docker Compose).
2. Variable de build **`SITE_URL`** = l'URL publique (ex. `https://kebetube.dakhine.tech`). Elle sert aux aperçus WhatsApp : sans elle, les images d'aperçu pointent vers `localhost`.
3. Port exposé : `3000`. Healthcheck : `GET /` sur l'hôte **`127.0.0.1`** (pas `localhost` : dans l'image Alpine, `localhost` résout en IPv6 alors que le serveur écoute en IPv4).

En production : https://kebetube.dakhine.tech (Coolify, branche `main`).

En local : `docker compose up --build`. Postgres et n8n rejoindront le compose en phase 2.

## Structure

```
src/
  app/            routes (composants serveur par défaut)
  components/     UI ; client : VideoPlayer, ShareButtons, FeedFilters, RelativeTime, BottomNav
  lib/data.ts     ← seul endroit qui lit les données (JSON aujourd'hui, Postgres en phase 2)
  lib/embed.ts    reconnaissance des liens YouTube/TikTok, URLs de lecteur et d'oEmbed
  lib/format.ts   libellés FR, dates relatives, normalisation pour la recherche
  lib/og.tsx      image d'aperçu (Open Graph) des vidéos et tendances
  data/           videos.json, trends.json
scripts/add-video.ts
```

## Décisions

- **Couche de données unique (`lib/data.ts`)**, déjà asynchrone : le passage à Postgres (phase 2) ne touche que ce fichier.
- **Contexte par tendance** : 5 à 10 textes par semaine pour les curateurs, au lieu d'un par vidéo.
- **Lecteur chargé au toucher** (miniature d'abord) : économie de données mobiles, pas de cookies YouTube/TikTok avant lecture. TikTok s'affiche en 9:16.
- **Aperçus de lien générés au build**, texte seul (≈ 50 Ko) : pas de dépendance réseau, léger pour WhatsApp.
- **Dates relatives calculées dans le navigateur** : les pages sont pré-générées, un « il y a 3 h » calculé au build resterait figé.
- **Recherche côté serveur** (`?q=`) : prête à journaliser les recherches en phase 2.

## Limites connues

- Contenu d'exemple uniquement tant que `add-video` n'a pas été lancé.
- oEmbed ne donne ni date de publication ni nombre de vues : on affiche la date d'ajout (vues réelles en phase 3 via l'API YouTube).
- Pas encore d'envoi de liens, de votes ni de base de données (phase 2).

Feuille de route complète : [`docs/PRD.md`](docs/PRD.md) (version figée ; la version vivante est le document Claude Docs du projet) et [`docs/sources-de-depart.md`](docs/sources-de-depart.md).
