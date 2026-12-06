# Phase 3 : collecte automatique

Deux fois par jour (11 h et 18 h à Dakar), la collecte lit des flux publics, repère les sujets portés par plusieurs sources et envoie des vidéos via `POST /api/ingest/video`. Les plus sûres sont publiées directement (voir « Publication automatique »), les autres arrivent en `pending` : un curateur publie.

## Fonctionnement

1. **Lire** : RSS des chaînes YouTube, RSS de médias sénégalais, Google Trends SN, et le palmarès « Tendances » de YouTube Sénégal (API officielle, voir plus bas). Aucun scraping. Un flux en panne est ignoré ; si aucune vidéo n'est lue, le workflow échoue pour être vu.
2. **Filtrer** : vidéos de moins de 18 h ; la charte V2 ([actualité neutre](./proposition-charte-actualite.md)) écarte l'interdit (faits divers sur des particuliers, contenus intimes, drogue, revues de presse) ; un sujet sensible (politique, justice, armée, migration, drames ; la religion est libre depuis le 6 décembre 2026) est gardé mais jamais publié sans curateur, ni par la collecte ni par l'app (liste de mots, donc imparfaite) ; les émissions entières (matinales, JT, Midi Show) ne sont pas proposées.
3. **Recouper** : deux titres parlent du même sujet s'ils partagent deux mots significatifs. Une chaîne `corrobore` (généraliste) doit être confirmée par une autre source ; une chaîne `direct` (série, musique, sport) passe toujours.
4. **Mesurer (Top YouTube)** : une vidéo qui atteint 3 fois la médiane des vues des vidéos plus anciennes de sa chaîne (au moins 1 000 vues, 5 vidéos de recul) décolle : elle entre sans confirmation et pèse comme deux sources. Les vues viennent du flux RSS, donc sans clé ; le PRD prévoyait l'API. Les émissions quotidiennes sont ignorées.
5. **Proposer** : 5 vidéos au plus par passage, 2 par chaîne, 2 par sujet, les plus confirmées d'abord ; 1 place reste aux chaînes `direct` que personne ne confirme, 1 aux tendances YouTube SN (2 au plus par passage). Une vidéo déjà en base n'est pas reproposée. **Dès 15 vidéos collectées en attente, la collecte ne propose plus rien** (`maxPending`) et n'enregistre que les sujets : elle reprend quand la file descend. Les vidéos publiées automatiquement ne comptent pas, et une vidéo collectée en attente depuis plus de 72 h est rejetée. Les envois publics ont leur propre file : ils ne comptent pas et ne peuvent pas arrêter la collecte. La raison est écrite dans `moderation_reason`.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `scripts/collecte/sources.json` | Chaînes, médias, réglages |
| `scripts/collecte/core.mjs` | Lecture, filtre, recoupement (fonctions pures, testées) |
| `scripts/collecte/collect.ts` | `npm run collecte` (essai à blanc) ou `npm run collecte -- --push` |
| `scripts/collecte/resolve-channels.ts` | `npm run collecte:chaines` : identifiants `UC…` à partir des `@noms` |
| `scripts/collecte/build-n8n.mjs` | `npm run collecte:n8n` génère `n8n/kebetube-collecte.json` ; un test refuse un fichier périmé |

## Installer dans n8n

Importer `n8n/kebetube-collecte.json` (inactif), remplacer `VOTRE-INSTANCE` dans « File d’attente », « Proposer à Kebetube » et « Enregistrer les sujets », leur associer un identifiant *Header Auth* (`Authorization` : `Bearer <KEBETUBE_API_KEY>`), lancer une fois à la main, puis activer. Ne pas l'associer à « Lire les flux », qui enverrait la clé à des tiers. Déployer d'abord la correction d'ingestion ci-dessous.

## Changement d'API

`POST /api/ingest/video` sans `status` : une vidéo nouvelle est créée en `pending`, une vidéo connue **garde son statut et sa catégorie**. Avant, la renvoyer sans statut la repassait en `pending`, donc la dépubliait. Avec un `status` explicite, rien ne change.

Champs facultatifs pour TikTok, envoyés par la collecte Apify (`kebetube-collecte-tiktok`) :
- `thumbnailUrl` : la couverture de la vidéo (`videoMeta.coverUrl` chez Apify). Seules les URL https des CDN d'images TikTok sont acceptées (`tiktokcdn.com`, `tiktokcdn-us.com`, `tiktokcdn-eu.com`, `ibyteimg.com`, `byteimg.com`) ; toute autre adresse reçoit une 400 et n'est jamais téléchargée. Le serveur télécharge l'image (5 Mo au plus, pas de redirection) et la range dans Garage, car les URL TikTok signées expirent. Si le téléchargement échoue (URL expirée) ou si Garage n'est pas configuré, la vidéo entre quand même, avec l'image générée.
- `creatorName` : le nom affiché du créateur (`authorMeta.nickName`), de 1 à 80 caractères, sans lien. Il ne sert que si l'oEmbed n'a donné que le « @compte » lu dans l'URL.
- Une nouvelle collecte ne remplace que ces valeurs provisoires (« @compte », image générée) : le nom ou la miniature choisis par un curateur restent.

## Rattachement aux tendances

Quand une vidéo collectée est **créée**, l'app lui suggère une tendance active si son titre en partage deux mots significatifs (titre, accroche, hashtags) ou tous les mots du slug. En cas d'égalité, rien. Un lien retiré par un curateur ne revient pas. La vidéo reste `pending`.

`GET /api/ingest/queue` (clé requise) renvoie les identifiants connus, le nombre de vidéos collectées en attente (`pending`) et celui des envois publics en attente (`submitted`).

## Publication automatique (3 décembre 2026)

La collecte TikTok (`kebetube-collecte-tiktok`) envoie `"autoPublish": true` pour toutes ses vidéos : le serveur seul décide, selon le créateur (voir plus bas).

La collecte ajoute `"autoPublish": true` au corps envoyé quand la vidéo (`isAutoPublishable`, réglages `autoPublish` de `sources.json`) :
- est confirmée par au moins une autre source (`minConfirmations` : 1), ou classée dans le top 20 des tendances YouTube Sénégal (`maxTrendingRank`) ;
- a moins de 7 jours (`maxAgeDays`) ;
- n'est pas en langue étrangère (déjà écartée par les tendances ; les chaînes suivies sont sénégalaises).

Ce n'est qu'une demande. Le serveur publie seulement :
- une vidéo **YouTube**, ou une vidéo **TikTok** d'un créateur déjà validé : un curateur a publié à la main au moins une de ses vidéos (une publication automatique ne compte pas). Le créateur est identifié par le pseudo du lien (`tiktok.com/@pseudo/video/…`), comparé au `creator_url` des vidéos publiées à la main. L'oEmbed TikTok ne nomme plus l'auteur (il ne renvoie que l'iframe, vérifié le 3 décembre 2026) et TikTok ouvre une vidéo quel que soit le pseudo écrit dans l'URL : ce pseudo n'est donc fiable que parce que cette route exige la clé API et que la collecte recopie le lien lu par Apify. Une proposition du public n'est jamais publiée ainsi (décidé le 3 décembre 2026) ;
- nouvelle ou encore `pending` : une vidéo rejetée ou masquée par un curateur le reste ;
- dans la limite de **6 par jour** (jour UTC, donc celui de Dakar), pour les deux collectes réunies. Au-delà, elle arrive en `pending`.

Un `status` explicite gagne toujours sur `autoPublish`. Une vidéo publiée ainsi ne reçoit pas de tendance suggérée (la suggestion est faite pour être vérifiée). La colonne `auto_published_at` garde la date de publication automatique.

**Résumé quotidien** : `GET /api/ingest/auto-published?hours=24` (clé requise, 1 à 168 h) liste ce qui est parti sans curateur, avec le statut actuel (une vidéo masquée depuis y figure encore).

**Rejet après 72 h** : à chaque appel de `GET /api/ingest/queue`, donc à chaque passage d'une collecte, les vidéos **collectées** en `pending` depuis plus de 72 h passent en `rejected`, avec la raison ajoutée à `moderation_reason`. Les propositions du public ne sont jamais rejetées ainsi. La file ne peut donc plus rester pleine.

**Gaming** : écarté des tendances, sauf en français (langue de la vidéo ou de l'audio) ou venant d'une chaîne au nom sénégalais (Sénégal, 221, Dakar, Galsen, wolof, SN).

## Chaînes découvertes (3 décembre 2026)

La liste fixe de `sources.json` ne suffit pas : les chaînes influentes changent. À chaque passage :
1. « Chaînes du jour » prend les chaînes des vidéos retenues dans les tendances YouTube Sénégal (donc sans clip en langue étrangère), hors liste fixe (`trendingChannels`). Une vidéo de gaming en français peut être en tendance, mais seule une chaîne de gaming sénégalaise est suivie ; les chaînes « - Topic » générées par YouTube ne le sont pas.
2. « Enregistrer les chaînes » les envoie à `POST /api/ingest/channels` (`{ "channels": [{ channelId, name, category }] }`, 50 au plus ; une entrée invalide est ignorée). L'app les garde dans `discovered_channels` (nombre de passages en tendance, une fois par 12 h au plus) et répond avec les chaînes vues en tendance depuis moins de **30 jours**, 40 au plus, les plus récentes d'abord. `GET /api/ingest/channels` donne la même liste.
3. « Sources » ajoute leurs flux RSS à la liste fixe (`discoveredFeeds`), en mode `corrobore` : une vidéo d'une chaîne découverte n'est proposée que si une autre source porte le sujet, si elle décolle sur sa chaîne ou si elle est en tendance.

Une chaîne qui ne revient plus dans les tendances sort d'elle-même après 30 jours. Si l'app ne répond pas, la collecte continue avec la liste fixe seule.

## Sujets confirmés

La collecte enregistre aussi les sujets portés par au moins deux sources dans la table `confirmed_topics`. Les curateurs y voient chaque matin quoi traiter ; rien n'est public. Un sujet déjà vu depuis moins de 7 jours (mêmes mots ou un titre en commun) est complété, sans perdre son statut.

| Route (clé requise) | Rôle |
| --- | --- |
| `POST /api/ingest/topics` | `{ "topics": [{ words, sources, titles }] }`, 50 au plus |
| `GET /api/ingest/topics?status=new&hours=24` | Sujets à traiter, les plus confirmés d'abord |
| `PATCH /api/ingest/topics/<id>` | `{ "status": "new" \| "used" \| "ignored" }` |

## Tendances automatiques (3 décembre 2026)

Voir [le PRD](./prd-tendances-auto.md). En bref :
- un sujet confirmé qui correspond à une tendance existante la ravive (`last_signal_at`) et passe en `used` ;
- à chaque `POST /api/ingest/topics`, le statut de chaque tendance publiée est recalculé : montante (moins de 48 h), au pic, retombée (aucune source depuis 3 jours). La réponse donne `signalled` et `statusChanged` ;
- l'accueil ne montre que les tendances actives depuis moins de 10 jours (3 au moins) ;
- une vidéo publiée automatiquement est rattachée directement à la tendance qu'elle évoque.

| Route (clé requise) | Rôle |
| --- | --- |
| `GET /api/ingest/trends` | Sujets candidats : `new`, 5 sources au moins, moins de 48 h, sans tendance existante |
| `POST /api/ingest/trends` | `{ topicId, title, summary, context, hashtags, category, generatedBy }` : publie (201), ravive l'existante (200) ou refuse (400 format, 404, 409 déjà traité, 422 interdit, fait absent des sources ou ton non neutre, 429 plafond de 3 par jour). Un sujet sensible est enregistré non publié (`sensitive: true` dans la réponse) ; 409 aussi quand le plafond de 2 brouillons sensibles par jour est atteint |
| `POST /api/ingest/signals` | `{ signals: [{ source, author, title, url, publishedAt, engagement }] }` (200 au plus) : entrée branchable ([PRD X](./prd-collecte-x.md)). Texte nettoyé (liens, mentions, emojis), 48 h au plus, URL `https` unique, interdit écarté ; un signal invalide n'empêche pas les autres (`created`, `skipped`). Gardés 7 jours |
| `GET /api/ingest/signals?hours=48` | Signaux récents, lus par la collecte (nœud « Signaux externes »). Ils ne comptent que dans les sujets confirmés : une source sociale compte pour une seule source, et seulement si 3 comptes au moins (20 réactions chacun) portent le sujet |
| `GET /api/ingest/auto-published` | Contient aussi `trends`, les tendances créées sur la période |

Le rédacteur est un script du serveur d'automatisation (hors de ce dépôt), lancé après chaque collecte.

## Sources

- Les 25 chaînes retenues ont leur identifiant `UC…` (API YouTube, `channels.list`, 1 unité chacune). `npm run collecte:chaines` complète les suivantes ; la clé `YOUTUBE_API_KEY` sert à ce script et aux tendances YouTube SN ; l'app ne la lit jamais.
- 20 sont actives. 5 sont désactivées, sans vidéo depuis plus de 30 jours au 1er décembre 2026 : The Vibe Sénégal, DD Records Sénégal, Sweet Senegal, Teranga Senegal TS TV, ML Senegal.
- 7 chaînes ajoutées le 1er décembre 2026 : Marodi TV, wiwsport, Lutte TV, FSF TV, puis Pape Sidy Fall (à confirmer par une autre source), Lagocomedy Sénégal (humour) et RAP221 (musique). Soit 27 chaînes actives.
- Médias testés le 1er décembre 2026 : Seneweb, Senego, Dakaractu, SeneNews, wiwsport, Leral, Le Quotidien (403 par moments). En échec : APS (403), Emedia (certificat), Dakarbuzz (522).
- Google Trends couvre le Sénégal, mais surtout par des matchs européens : signal faible.

## Tendances YouTube Sénégal

TikTok n'offre aucune voie automatique utilisable (Research API réservée aux universités américaines et européennes, oEmbed muet, voir le PRD). Le palmarès « Tendances » de YouTube pour le Sénégal la remplace en partie : beaucoup de clips viraux sur TikTok y sont aussi.

- Appel : `videos.list` avec `chart=mostPopular&regionCode=SN&maxResults=50`, **1 unité de quota** par passage (2 par jour sur 10 000).
- Le palmarès mêle clips et séries sénégalais, jeux vidéo français et dessins animés étrangers. `parseYouTubeTrending` écarte les jeux (catégorie 20 ou mots comme GTA, eFootball, Roblox, « gaming » dans le nom de la chaîne), les vidéos dont l'audio **et** les métadonnées sont dans une langue étrangère, et celles de plus de 14 jours. Au 2 décembre 2026 : 24 vidéos gardées sur 50, surtout de la musique (Jeeba et Wally Seck, Pape Diouf, Ndongo Dara J) et des bandes-annonces de séries (Marodi, Sango Gouma).
- Une vidéo en tendance pèse comme deux confirmations, passe même venant d'une chaîne `corrobore`, garde la charte, n'est pas reproposée. Catégorie : musique (10), sport (17), humour (23), sinon culture ; la curation corrige.
- Réglages dans `sources.json` (`youtubeTrending`) : `maxPerRun` 2, `reservedPerRun` 1, `maxAgeDays` 14.
- n8n : nœud « Tendances YouTube SN ». Remplacer `VOTRE-CLE-YOUTUBE` à l'import (jamais dans ce dépôt). En panne (clé absente, quota), la collecte continue sans lui.
- La clé est refusée en IPv6 sur le VPS (403) : le CLI force IPv4, le conteneur n8n n'a pas d'IPv6.

## Pas encore fait

- Le critère de sortie de la phase 3 demande que la collecte tourne en production plusieurs matins de suite.
- Extraction par IA : faite pour les tendances (Ollama, gratuit) ; plafond mensuel à fixer si une API payante est ajoutée.
