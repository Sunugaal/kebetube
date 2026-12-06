# PRD : collecte X (Twitter) et entrées branchables

Rédigé le 3 décembre 2026 à la demande du propriétaire. Complète la [collecte](./phase3-collecte.md) et les [tendances automatiques](./prd-tendances-auto.md). Statut : **en production depuis le 3 décembre 2026** (workflow `kebetube-collecte-x`). Mis à jour le 6 décembre 2026.

## Problème

Une partie des sujets du moment au Sénégal naît sur X (lutte, Lions, polémiques autour d'artistes, cérémonies comme les CAF Awards), souvent avant les médias et YouTube. Aujourd'hui, Kebetube ne lit pas X : un sujet n'y gagne aucune source, et une tendance naît plus tard qu'elle ne pourrait.

L'API officielle de X est payante et chère pour notre usage. Les acteurs Apify, déjà utilisés pour TikTok, la contournent pour une fraction du prix.

## Objectifs

1. Ajouter X comme **source de signaux** : un sujet dont parlent plusieurs comptes sénégalais gagne une source de plus et peut devenir une tendance plus tôt.
2. Rester **dans le plan gratuit d'Apify** (5 $ de crédit par mois), TikTok compris.
3. En profiter pour créer une **porte d'entrée générique** : n'importe qui peut brancher une nouvelle source (X aujourd'hui, Instagram, Facebook ou une radio demain) sans toucher au cœur de l'app.

Non-objectifs : afficher des tweets sur le site, suivre des comptes privés, analyser le sentiment, publier sur X.

## Architecture : l'app comme véhicule, les entrées branchées autour

Le principe, déjà suivi par la collecte YouTube, TikTok et les tendances automatiques, devient une règle :

| Dans l'app (le dépôt) | Autour de l'app (workflows n8n, scripts, humains) |
| --- | --- |
| Données, pages, partage | Où et comment chercher (YouTube, RSS, TikTok, X…) |
| **Garde-fous** : charte, vérification des faits, doublons, plafonds, seuils | Qui rédige (modèle local, modèle gratuit, gabarit, curateur) |
| Calcul des sujets confirmés et du statut des tendances | Fréquence, budget, clés des services externes |
| API d'ingestion documentée et testée | Exemples de workflows fournis dans le dépôt |

Les garde-fous restent dans l'app : une entrée branchée par un contributeur ne peut pas les contourner. Elle n'a donc pas besoin d'être digne de confiance. Elle propose, l'app décide. Chaque entrée a un nom de source (`x`, `tiktok`, `rss:<média>`) pour mesurer ce qu'elle apporte et la couper si elle pollue.

Conséquence pour les contributeurs : brancher une source revient à écrire un workflow qui envoie des signaux à l'API, sans modifier le code de l'app. Les workflows de référence sont exportés dans le dépôt (`integrations/n8n/`, sans clés ni identifiants) pour être importés tels quels.

## Fonctionnement proposé

### 1. Nouvelle entrée générique : les signaux

- `POST /api/ingest/signals` (clé `KEBETUBE_API_KEY`). Reçoit une liste de signaux `{source, author, title, url, publishedAt, engagement}` :
  - `title` est le texte du post nettoyé, limité à 280 caractères ;
  - `author` est un identifiant public (pseudo) ;
  - **aucune donnée personnelle** au-delà de ce qui est public, ni photo ni localisation.
- L'app filtre à l'entrée : charte (`isExcluded`), signaux de plus de 48 h, doublons d'URL. Elle garde les signaux 7 jours, puis les supprime.
- `GET /api/ingest/signals?hours=48` : la collecte (n8n) les lit et les ajoute aux siens avant de calculer les sujets confirmés (`confirmedTopics`).

Alternative écartée : faire calculer ses propres sujets au workflow X, puis les envoyer à `POST /api/ingest/topics`. Les mots d'un sujet calculé sur X seul diffèrent souvent de ceux des médias : l'app ne fusionnerait pas les deux, et le sujet n'aurait pas ses sources additionnées.

### 2. Poids de X dans un sujet

X est bruyant (comptes coordonnés, hashtags poussés). Règle proposée :
- un sujet ne compte X comme source que si **au moins 3 comptes différents** en parlent, chacun avec un minimum d'engagement (par exemple 20 j'aime) ;
- X compte alors pour **une seule source**, quel que soit le nombre de comptes. Avec le seuil de 5 sources des tendances automatiques, X seul ne peut donc pas créer une tendance : il faut au moins 4 autres sources (médias, YouTube, TikTok).

### 3. Workflow n8n `kebetube-collecte-x`

- Deux fois par jour, 15 minutes avant la collecte (10 h 45 et 17 h 45, heure de Dakar).
- Un acteur Apify de recherche X, payé au résultat. Candidats (prix affichés le 3 décembre 2026, à vérifier par un essai réel sur le plan gratuit) :

  | Acteur | Prix affiché |
  | --- | --- |
  | `xquik/x-tweet-scraper` | 0,15 $ les 1 000 tweets, « sur tous les plans » |
  | `scrape.badger/twitter-tweets-scraper` | 0,15 $ les 1 000 tweets (plans payants) |
  | `xtdata/twitter-x-scraper` | 0,40 $ les 1 000 tweets |

- Deux recherches par passage, 50 tweets au plus chacune :
  1. **Comptes suivis** : une liste de comptes publics sénégalais (médias, sport, culture, humoristes), sur le modèle de la liste TikTok, avec `-filter:replies`, moins de 24 h et un minimum d'engagement ;
  2. **Mots-clés** : `Sénégal`, `Dakar`, `Lions`, `lutte`, des hashtags du moment repris des tendances Kebetube actives, avec `lang:fr` et un minimum d'engagement. Le wolof n'est pas toujours reconnu par X : les comptes suivis compensent.
- Le workflow nettoie les tweets (liens, mentions, emojis), envoie les signaux à l'app, et s'arrête si le budget est dépassé (voir ci-dessous). `errorWorkflow` : l'alerte commune.

### 4. Budget Apify (plan gratuit, 5 $ par mois)

| Poste | Estimation | Garde-fou |
| --- | --- | --- |
| TikTok (15 comptes × 2 vidéos par jour) | à mesurer sur une semaine : environ 0,004 $ par vidéo d'après les deux premiers passages, soit 2 à 3,6 $ par mois | `maxTotalChargeUsd` 0,50 par passage (existant) |
| X (2 passages × 100 tweets par jour) | 6 000 tweets par mois, 0,9 à 2,4 $ selon l'acteur | `maxTotalChargeUsd` 0,05 par passage |
| Total | 3 à 6 $ : **juste**, d'où les règles suivantes | |

Règles de coût :
1. **Budget partagé** : chaque workflow Apify lit la consommation du mois (`GET /v2/users/me/limits`) avant de lancer l'acteur. X s'arrête à 4,50 $ ; TikTok, depuis le 6 décembre 2026, à 60 % de la limite (3 $), pour laisser à X de quoi finir le mois. Le 6 décembre, 0,34 $ étaient consommés.
2. **Priorité** : si le budget se resserre, X passe à un seul passage par jour avant que TikTok soit réduit. TikTok apporte des vidéos (le contenu du site), X seulement des signaux.
3. **Mesure** : le résumé de 20 h affiche la consommation Apify du mois. KEBE-43 tranche au bout d'une semaine de mesures réelles.
4. **Passage au payant** : si les deux sources prouvent leur intérêt, le plan Starter d'Apify suffit (à vérifier au moment voulu). Il suffira de relever les plafonds, sans toucher à l'architecture.

### 5. Charte

Les tweets passent par la même charte que les autres sources. Le propriétaire envisage de la faire évoluer pour couvrir l'actualité de façon neutre (par exemple une fuite de documents militaires), ce qui fera l'objet d'une décision séparée. X rendra la question plus fréquente : c'est la source la plus politique.

## Étapes

1. **Essai** (fait le 3 décembre 2026, voir plus bas) : un passage manuel par acteur candidat sur le plan gratuit (50 tweets). Mesurer le coût réel, la qualité (comptes sénégalais trouvés, tweets en français et en wolof) et les limites du plan gratuit.
2. **App** (fait le 3 décembre 2026) : entrée `signals`, intégration dans `confirmedTopics` (règle des 3 comptes avec 20 réactions chacun, une seule source), nœud « Signaux externes » de la collecte (en panne : la collecte continue sans), tests.
3. **Collecte** (fait) : la collecte n8n lit les signaux (3 décembre) ; workflow `kebetube-collecte-x` en production (3 décembre) ; garde-fou budget dans les deux workflows Apify (X le 3 décembre, TikTok le 6) ; export des deux workflows dans `n8n/` le 6 décembre, sans les clés (`{{APIFY_TOKEN}}`, `{{KEBETUBE_API_KEY}}`) ni les 4 comptes personnels, à remettre à la main en cas de réimport.
4. **Mesure** après une semaine (KEBE-43) : sujets confirmés grâce à X, tendances nées plus tôt, coût réel.

## Premiers résultats (6 décembre 2026)

- 4 passages réussis sur 5 depuis le 4 décembre ; l'échec du 5 décembre (10 h 45) était une coupure de l'app pendant un redéploiement.
- Sur les 54 derniers sujets confirmés, 3 comptent X parmi leurs sources (Ibrahim Mbaye à Aston Villa, l'affaire Pape Thiaw et Sadio Mané, le Mondial U17).
- TikTok n'appelle plus Apify depuis le 5 décembre : la file d'attente des curateurs est pleine (15 vidéos en attente, plafond du workflow). Le budget n'est pas en cause.

## Risques

| Risque | Mitigation |
| --- | --- |
| Acteur Apify cassé ou retiré (X change souvent) | Deux candidats testés, acteur choisi par une seule variable du workflow ; la collecte continue sans X |
| Campagne coordonnée ou hashtag poussé | 3 comptes minimum, X compte pour une seule source, seuil de 5 sources inchangé |
| Sujets politiques plus fréquents | Charte appliquée à l'entrée des signaux et au brouillon |
| Budget dépassé | Lecture de la consommation avant chaque passage, plafond par passage, priorité à TikTok |
| Conditions d'utilisation de X | Lecture seule de posts publics, rien n'est republié ; seuls des mots-clés et des liens servent au calcul |

## Questions ouvertes

- Liste des comptes X suivis : **validée le 3 décembre 2026** (les 14 comptes ci-dessous et les 4 comptes personnels repérés dans l'essai).

## Essai du 3 décembre 2026 et comptes proposés

Essai réel avec `xquik/x-tweet-scraper` sur le plan gratuit :
- **Recherche par mots-clés** (`Sénégal OR Dakar OR Lions OR galsen`, français, 50 j'aime au moins, depuis le 1er décembre, tri « Top ») : 100 tweets, 0,015 $ facturés pour les tweets plus 0,0007 $ d'usage de la plateforme. Tous en français, mais dominés par des comptes de foot étrangers (France, Maroc, RDC) et des échanges d'insultes après les CAF Awards. **Bruit confirmé** : la recherche par mots-clés reste secondaire, avec un seuil d'engagement plus haut et le filtre de charte.
- **Comptes suivis** : 34 comptes candidats testés, à 2 tweets chacun (43 tweets, moins de 0,01 $). 14 sont actifs et confirmés :

| Compte | Abonnés | Type |
| --- | --- | --- |
| `@Fsfofficielle` | 686 000 | Fédération de football |
| `@seneweb` | 583 000 | Média |
| `@JoueursSN` | 397 000 | Football (joueurs sénégalais) |
| `@senego` | 384 000 | Média people et société |
| `@dakaractu` | 358 000 | Média |
| `@Senenews` | 192 000 | Média |
| `@taggatsn` | 140 000 | Média sport et société |
| `@Galsenfootsn` | 110 000 | Football |
| `@wiwsport` | 107 000 | Sport |
| `@Pressafrik` | 76 000 | Média |
| `@APS_Senegal` | 71 000 | Agence de presse publique |
| `@BrutAfrique` | 35 000 | Média vidéo africain |
| `@ActuFSn` | 18 000 | Football |
| `@EquipeNsenegal` | 6 000 | Équipe nationale (peu active) |

Écartés : comptes inactifs depuis des mois ou des années (`@senepeople`, `@xibaaru`, `@Rts1senegal`, `@dakarmatin`, `@dakarbuzz`, `@lesoleilSN`, `@kewoulo`), homonyme douteux (`@SenePlus`, 11 abonnés), et une vingtaine de pseudos devinés qui n'existent pas ou ne publient rien (RTS, 2STV, Leral, Le Quotidien, CNG de lutte, Youssou Ndour…).

**Manques** : la culture, la musique, l'humour et la lutte sont presque absents de la liste. Ils doivent y être. Sur X, ces milieux passent surtout par des comptes personnels. Pistes :
1. retrouver sur X les créateurs TikTok déjà validés ;
2. 4 comptes personnels très engagés repérés dans l'essai, acceptés par le propriétaire. Ce sont des particuliers : leurs pseudos restent dans la configuration du workflow, pas dans ce dépôt ;
3. faire évoluer la liste chaque semaine avec les auteurs sénégalais les plus repris dans la recherche par mots-clés, comme pour les chaînes YouTube découvertes.

Les médias d'actualité (Seneweb, Dakaractu, PressAfrik, APS) parlent surtout de politique : leur apport dépend de la [charte « actualité neutre »](./proposition-charte-actualite.md).
- Faut-il garder le lien du tweet le plus repris pour l'afficher comme source d'une tendance ? Non pour la V1.
