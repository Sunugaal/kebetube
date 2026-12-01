# Phase 3 : collecte automatique

Deux fois par jour (11 h et 18 h à Dakar), la collecte lit des flux publics, repère les sujets portés par plusieurs sources et **propose** des vidéos via `POST /api/ingest/video`. Elles arrivent en `pending` : un curateur publie.

## Fonctionnement

1. **Lire** : RSS des chaînes YouTube, RSS de médias sénégalais, Google Trends SN. Aucune clé, aucun scraping. Un flux en panne est ignoré ; si aucune vidéo n'est lue, le workflow échoue pour être vu.
2. **Filtrer** : vidéos de moins de 18 h ; la charte V1 écarte politique conflictuelle et faits divers (liste de mots, donc imparfaite).
3. **Recouper** : deux titres parlent du même sujet s'ils partagent deux mots significatifs. Une chaîne `corrobore` (généraliste) doit être confirmée par une autre source ; une chaîne `direct` (série, musique, sport) passe toujours.
4. **Mesurer (Top YouTube)** : une vidéo qui atteint 3 fois la médiane des vues des vidéos plus anciennes de sa chaîne (au moins 1 000 vues, 5 vidéos de recul) décolle : elle entre sans confirmation et pèse comme deux sources. Les vues viennent du flux RSS, donc sans clé ; le PRD prévoyait l'API. Les émissions quotidiennes sont ignorées.
5. **Proposer** : 15 vidéos au plus par passage, 3 par chaîne, 4 par sujet, les plus confirmées d'abord ; 4 places restent aux chaînes `direct` que personne ne confirme. La raison est écrite dans `moderation_reason`.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `scripts/collecte/sources.json` | Chaînes, médias, réglages |
| `scripts/collecte/core.mjs` | Lecture, filtre, recoupement (fonctions pures, testées) |
| `scripts/collecte/collect.ts` | `npm run collecte` (essai à blanc) ou `npm run collecte -- --push` |
| `scripts/collecte/resolve-channels.ts` | `npm run collecte:chaines` : identifiants `UC…` à partir des `@noms` |
| `scripts/collecte/build-n8n.mjs` | `npm run collecte:n8n` génère `n8n/kebetube-collecte.json` ; un test refuse un fichier périmé |

## Installer dans n8n

Importer `n8n/kebetube-collecte.json` (inactif), remplacer `VOTRE-INSTANCE` dans le nœud « Proposer à Kebetube », lui associer un identifiant *Header Auth* (`Authorization` : `Bearer <KEBETUBE_API_KEY>`), lancer une fois à la main, puis activer. Déployer d'abord la correction d'ingestion ci-dessous.

## Changement d'API

`POST /api/ingest/video` sans `status` : une vidéo nouvelle est créée en `pending`, une vidéo connue **garde son statut et sa catégorie**. Avant, la renvoyer sans statut la repassait en `pending`, donc la dépubliait. Avec un `status` explicite, rien ne change.

## Rattachement aux tendances

Quand une vidéo collectée est **créée**, l'app lui suggère une tendance active si son titre en partage deux mots significatifs (titre, accroche, hashtags) ou tous les mots du slug. En cas d'égalité, rien. Un lien retiré par un curateur ne revient pas. La vidéo reste `pending`.

## Sujets confirmés

La collecte enregistre aussi les sujets portés par au moins deux sources dans la table `confirmed_topics`. Les curateurs y voient chaque matin quoi traiter ; rien n'est public. Un sujet déjà vu depuis moins de 7 jours (mêmes mots ou un titre en commun) est complété, sans perdre son statut.

| Route (clé requise) | Rôle |
| --- | --- |
| `POST /api/ingest/topics` | `{ "topics": [{ words, sources, titles }] }`, 50 au plus |
| `GET /api/ingest/topics?status=new&hours=24` | Sujets à traiter, les plus confirmés d'abord |
| `PATCH /api/ingest/topics/<id>` | `{ "status": "new" \| "used" \| "ignored" }` |

## Sources

- Les 25 chaînes retenues ont leur identifiant `UC…` (API YouTube, `channels.list`, 1 unité chacune). `npm run collecte:chaines` complète les suivantes ; la clé `YOUTUBE_API_KEY` ne sert qu'à ce script, ni l'app ni le workflow n8n ne la lisent.
- 20 sont actives. 5 sont désactivées, sans vidéo depuis plus de 30 jours au 1er décembre 2026 : The Vibe Sénégal, DD Records Sénégal, Sweet Senegal, Teranga Senegal TS TV, ML Senegal.
- 4 chaînes ajoutées le 1er décembre 2026 : Marodi TV, wiwsport, Lutte TV, FSF TV. Soit 24 chaînes actives.
- Médias testés le 1er décembre 2026 : Seneweb, Senego, Dakaractu, SeneNews, wiwsport, Leral, Le Quotidien (403 par moments). En échec : APS (403), Emedia (certificat), Dakarbuzz (522).
- Google Trends couvre le Sénégal, mais surtout par des matchs européens : signal faible.

## Pas encore fait

- Le critère de sortie de la phase 3 demande que la collecte tourne en production plusieurs matins de suite.
- Extraction par IA (plafond mensuel à fixer, voir le PRD).
