# Contribuer à Kebetube 🇸🇳

Merci de ton intérêt pour **Kebetube** ! Ce projet est open-source et vise à rendre l'actualité vidéo sénégalaise (YouTube et TikTok) lisible, contextualisée et facile à partager sur WhatsApp.

Pour comprendre la vision produit et la feuille de route complète, commence par lire [`docs/PRD.md`](docs/PRD.md).

---

## 1. Démarrer en local

### Option A — Rapide (sans base de données)
Utile pour travailler sur l'UI, la recherche, le partage WhatsApp ou les composants :

```bash
git clone https://github.com/Sunugaal/kebetube.git
cd kebetube
npm install
npm run dev
```

Sans `DATABASE_URL`, l'application lit automatiquement les données d'exemple dans `src/data/trends.json` et `src/data/videos.json`.

### Option B — Environnement complet (Next.js + PostgreSQL 17)
Utile pour tester les soumissions, réactions, signalements et l'API d'ingestion :

```bash
cp .env.example .env
docker compose up -d --build
```

L'application démarre sur `http://127.0.0.1:3000` (vérification : `curl http://127.0.0.1:3000/api/health`).

---

## 2. Structure du code

```text
src/
  app/
    page.tsx                          Page d'accueil vitrine
    app/                              Application mobile-first (/app, /tendances, /video, /recherche, /createurs, /proposer)
    api/                              Routes API (submissions, reactions, reports, card, thumbnails, ingest, health)
  components/                         Composants UI (VideoPlayer, ShareButtons, ReactionBar, SubmitVideoForm…)
  lib/
    data.ts                           Seule couche d'accès aux données (Postgres en prod, JSON en repli)
    db.ts                             Pool PostgreSQL, migrations idempotentes et seed initial
    storage.ts                        Client S3/Garage pour les miniatures TikTok
    embed.ts / oembed.ts              Reconnaissance YouTube/TikTok et récupération oEmbed
    og.tsx                            Images Open Graph (1200×630) et cartes statut WhatsApp (1080×1920)
    format.ts                         Normalisation de recherche (sans accents) et libellés FR
  data/                               Jeu de données initial (trends.json, videos.json)
scripts/
  add-video.ts                        Script CLI phase 1 pour ajouter une vidéo dans videos.json
docs/
  PRD.md                              Spécification produit v0.2
  sources-de-depart.md                Liste initiale des chaînes YouTube et comptes TikTok suivis
```

---

## 3. Règles d'architecture et principes à respecter

1. **Tout accès aux données passe par `src/lib/data.ts`** : les pages et routes API ne doivent pas exécuter de SQL directement en dehors de `data.ts` / `db.ts`.
2. **Respect des CGU des plateformes** :
   - On intègre les vidéos via les lecteurs officiels (`youtube-nocookie`, lecteur TikTok) chargés uniquement au toucher.
   - Aucun téléchargement ou réhébergement de vidéo (pas de `yt-dlp` ni de scraping).
   - Seules les miniatures TikTok (dont les URLs expirent) sont mises en cache via `src/lib/storage.ts`.
3. **Vie privée** : aucun compte requis, aucune adresse IP stockée en clair (identifiant de session haché côté serveur pour l'anti-spam et les réactions).
4. **Curation humaine** : les soumissions publiques créent des vidéos en statut `pending` (jamais publiées automatiquement sans validation).
5. **Charte éditoriale V2 « actualité neutre »** : libre (culture, musique, humour, sport, diaspora, société), sensible (politique, justice, armée, migration, drames, religion : toujours validé par un curateur, écrit de façon neutre), interdit (contenus intimes ou humiliants, particuliers mis en cause, haine). Voir [`docs/proposition-charte-actualite.md`](docs/proposition-charte-actualite.md).

---

## 4. Comment aider ?

Voici des pistes de contributions particulièrement utiles :

- **UI / Mobile / Accessibilité** : ergonomie sur petits écrans et connexions lentes (optimisation du poids des pages).
- **Recherche & langues** : tolérance aux variantes orthographiques wolof/français dans `src/lib/format.ts`.
- **Tests** : tests unitaires Vitest sur les cas limites (`embed.ts`, `format.ts`, routes API).
- **Accessibilité & i18n** : amélioration des libellés et future prise en charge wolof/anglais.
- **Signaler un bug / proposer une amélioration** : ouvre une *Issue* GitHub en décrivant le contexte, le comportement attendu et les étapes pour reproduire.

---

## 5. Processus de Pull Request

1. Crée une branche depuis `main` (`feat/ma-fonctionnalite` ou `fix/mon-correctif`).
2. Limite chaque PR à un sujet clair et garde les modifications ciblées.
3. Vérifie que toutes les vérifications passent avant de soumettre :
   ```bash
   npm run lint
   npm run typecheck
   npm test
   SITE_URL=https://kebetube.dakhine.tech npm run build
   ```
4. N'inclus **jamais** de fichier `.env` réel ni de clé/secret dans tes commits.
