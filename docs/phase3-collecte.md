# Phase 3 : collecte automatique

Deux fois par jour (11 h et 18 h à Dakar), la collecte lit des flux publics, repère les sujets portés par plusieurs sources et **propose** des vidéos via `POST /api/ingest/video`. Elles arrivent en `pending` : un curateur publie.

## Fonctionnement

1. **Lire** : RSS des chaînes YouTube, RSS de médias sénégalais, Google Trends SN. Aucune clé, aucun scraping. Un flux en panne est ignoré ; si aucune vidéo n'est lue, le workflow échoue pour être vu.
2. **Filtrer** : vidéos de moins de 18 h ; la charte V1 écarte politique conflictuelle et faits divers (liste de mots, donc imparfaite).
3. **Recouper** : deux titres parlent du même sujet s'ils partagent deux mots significatifs. Une chaîne `corrobore` (généraliste) doit être confirmée par une autre source ; une chaîne `direct` (série, musique, sport) passe toujours.
4. **Proposer** : 15 vidéos au plus par passage, 3 par chaîne, les plus confirmées d'abord. La raison est écrite dans `moderation_reason`.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `scripts/collecte/sources.json` | Chaînes, médias, réglages |
| `scripts/collecte/core.mjs` | Lecture, filtre, recoupement (fonctions pures, testées) |
| `scripts/collecte/collect.ts` | `npm run collecte` (essai à blanc) ou `npm run collecte -- --push` |
| `scripts/collecte/build-n8n.mjs` | `npm run collecte:n8n` génère `n8n/kebetube-collecte.json` ; un test refuse un fichier périmé |

## Installer dans n8n

Importer `n8n/kebetube-collecte.json` (inactif), remplacer `VOTRE-INSTANCE` dans le nœud « Proposer à Kebetube », lui associer un identifiant *Header Auth* (`Authorization` : `Bearer <KEBETUBE_API_KEY>`), lancer une fois à la main, puis activer. Déployer d'abord la correction d'ingestion ci-dessous.

## Changement d'API

`POST /api/ingest/video` sans `status` : une vidéo nouvelle est créée en `pending`, une vidéo connue **garde son statut et sa catégorie**. Avant, la renvoyer sans statut la repassait en `pending`, donc la dépubliait. Avec un `status` explicite, rien ne change.

## Sources

- 5 des 25 chaînes retenues ont un identifiant `UC…` vérifié (titre du flux RSS). Les autres ont `channelId: null` et `enabled: false`, à compléter par l'API YouTube comme prévu dans le PRD.
- 4 chaînes ajoutées le 1er décembre 2026, identifiant vérifié : Marodi TV, wiwsport, Lutte TV, FSF TV. Soit 9 chaînes actives.
- DD Records Sénégal : un identifiant existe, mais son flux ne contient rien depuis juin 2025 ; à confirmer.
- Médias testés le 1er décembre 2026 : Seneweb, Senego, Dakaractu, SeneNews, wiwsport, Leral, Le Quotidien (403 par moments). En échec : APS (403), Emedia (certificat), Dakarbuzz (522).
- Google Trends couvre le Sénégal, mais surtout par des matchs européens : signal faible.

## Pas encore fait

- Les sujets confirmés ne sont qu'affichés par `npm run collecte` : il n'existe pas de table pour les stocker, donc le critère de sortie de la phase 3 n'est pas atteint.
- Rattachement aux tendances, extraction par IA, Top YouTube et Santé.
