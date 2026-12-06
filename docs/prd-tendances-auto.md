# PRD : tendances automatiques

Décidé le 3 décembre 2026 avec le propriétaire. Complète le [PRD principal](./PRD.md) et la [collecte](./phase3-collecte.md).

## Problème

Les vidéos arrivent désormais seules (publication automatique, chaînes découvertes), mais les tendances, la vitrine du site, restent entièrement manuelles :
- les 10 tendances en base ont été écrites par un curateur, la dernière modifiée le 1er décembre ;
- leur statut ne bouge jamais : « Ada Fass fait tomber Balla Gaye 2 » était encore « au pic » le 3 décembre ;
- la collecte repère pourtant des sujets confirmés par plusieurs sources (28 en 48 h, dont « CAF Awards » avec 6 sources), qui restent invisibles ;
- les vidéos publiées automatiquement ne sont rattachées à aucune tendance.

Le curateur devient le goulot, et la vitrine vieillit.

## Objectif

Une tendance naît, vit et retombe sans intervention, avec des garde-fous assez stricts pour publier directement. Le curateur ne fait plus que retirer ce qui ne va pas, au vu du résumé de 20 h.

Non-objectifs : traduction en wolof, classement par score (PRD principal), tendances venant de TikTok seul.

## Décisions du propriétaire (3 décembre 2026)

| Question | Décision |
| --- | --- |
| Brouillon à valider ou publication directe ? | Publication directe, retrait possible au vu du résumé de 20 h |
| Quelle IA rédige ? | D'abord l'IA locale du VPS (Ollama, gratuite). En secours : OpenRouter, modèles gratuits seulement |
| Seuil | 5 sources au moins |

## Fonctionnement

### 1. Naissance

Après chaque collecte (11 h 20 et 18 h 20, heure de Dakar), un script du serveur d'automatisation (dépôt d'infrastructure privé) :
1. demande à l'app les **sujets candidats** (`GET /api/ingest/trends`) : sujet confirmé encore `new`, au moins 5 sources, vu dans les 48 dernières heures, sans tendance existante qui le couvre. 5 au plus, les plus confirmés d'abord ;
2. en traite 2 au plus. Pour chacun, il donne les titres (20 au plus) à l'IA, qui rend un titre, une phrase de résumé, 2 ou 3 phrases de contexte, 2 à 4 hashtags et une catégorie, ou un refus ;
3. envoie le brouillon à l'app (`POST /api/ingest/trends`), qui le vérifie à nouveau et le publie.

Rédacteurs, dans l'ordre (le propriétaire a inversé l'ordre initial le 3 décembre 2026 : meilleure rédaction d'abord, IA locale en secours) :
1. **OpenRouter**, seulement si une clé `OPENROUTER_API_KEY` est configurée dans l'environnement privé du script : modèles **gratuits uniquement** (`OPENROUTER_MODELS`, par défaut Gemma 4 31B puis Nemotron 3 Ultra). Le script ignore tout identifiant qui ne finit pas par `:free` et demande à OpenRouter un prix maximal de zéro. Les modèles gratuits conservent les requêtes : le compte doit l'accepter, ce qui est sans enjeu ici, car seuls des titres publics sont envoyés. Le 3 décembre 2026, aucun modèle DeepSeek n'était gratuit ; le propriétaire a refusé DeepSeek V4.1 Flash payant pour l'instant ;
2. **Ollama** sur le VPS (`qwen3.5:4b`, 30 à 60 s par sujet, gratuit, rien ne sort du VPS), en secours. Il prend le verrou commun aux tâches Ollama et attend au plus 10 minutes.

Un brouillon refusé par l'app pour un nom ou un chiffre inventé est réécrit une fois par le même rédacteur, puis passe au suivant. Si tous les rédacteurs jugent le sujet hors charte, il est marqué `ignored`.

### 2. Garde-fous côté app

L'app est la seule à décider : un rédacteur ne fait que proposer.
- **Format** : titre de 6 à 80 caractères, résumé de 30 à 220, 2 ou 3 phrases de contexte, 2 hashtags au moins, catégorie connue, aucun lien.
- **Charte V2 « actualité neutre »** ([proposition adoptée](./proposition-charte-actualite.md)), testée sur le brouillon **et** les titres des sources. Sujet **interdit** : marqué `ignored`. Sujet **sensible** (politique, justice, armée, migration, drames ; la religion est libre depuis le 6 décembre 2026) : la tendance est enregistrée **non publiée** (`sensitive`), un curateur la publie dans NocoDB ; un brouillon sensible qui juge (« honteux », « coupable », « mascarade »…) est refusé (422 « Ton non neutre »), 2 brouillons sensibles par jour au plus (409 au-delà, le sujet reste `new`). Les deux plafonds sont séparés : les brouillons sensibles ne comptent pas dans les 3 tendances publiées. Pour que l'actualité ne prenne pas toutes les places, le meilleur sujet libre passe toujours en tête des candidats (`GET /api/ingest/trends`, champ `sensitive`) ; les sujets interdits n'y figurent pas.
- **Faits vérifiés** : tout nom propre (mot en majuscule hors début de phrase) et tout nombre du brouillon doit figurer dans les titres des sources. Sinon refus (422) avec la liste. Ce contrôle a bloqué « Real Madrid », « Lagos » et « Ismaila Sarr » inventés pendant les essais. Depuis le 5 décembre 2026, une **fonction accolée à un nom** (« le président Ousmane Sonko », « le Premier ministre Al Aminou Lô ») doit aussi figurer avec ce nom dans un titre, complément compris : « président » ne vaut pas « président de l’Assemblée nationale », ni « ministre » « Premier ministre ». Le contrôle ne vérifie pas qui fait quoi (« X accuse Y ») : le curateur relit toujours chaque attribution d’un brouillon sensible.
- **Doublon** : si une tendance existante, même retombée, couvre le sujet (mots du sujet ou du titre proposé), elle est seulement ravivée.
- **Plafond** : 3 tendances automatiques par jour UTC (429 au-delà).
- **Trace** : colonnes `auto_generated_at`, `topic_id`, `generated_by` (modèle).

Le sujet passe en `used` dès qu'il a donné ou ravivé une tendance.

### 3. Vie : statut automatique

Chaque tendance publiée, écrite à la main ou non, a une date `last_signal_at` : la dernière fois qu'une source en a parlé. Elle avance quand :
- une collecte enregistre un sujet confirmé qui correspond à la tendance (le sujet passe alors en `used`, il ne donnera pas de doublon) ;
- une vidéo est rattachée à la tendance.

À chaque collecte, le statut est recalculé :

| Statut | Règle |
| --- | --- |
| montante | tendance de moins de 48 h |
| au pic | une source depuis moins de 3 jours |
| retombée | aucune source depuis 3 jours (reprend vie si une source revient) |

L'accueil et la page Tendances ne montrent que les tendances actives depuis moins de 10 jours, complétées par les plus récentes s'il en reste moins de 3. La page d'une tendance plus ancienne reste accessible (liens partagés) et la recherche la trouve.

Le statut est donc écrasé à chaque collecte : un curateur qui veut figer une tendance la dépublie ou change sa date.

### 4. Rattachement des vidéos

- Une vidéo publiée automatiquement est rattachée directement à la tendance qu'elle évoque (même règle que la suggestion : deux mots significatifs en commun, aucune égalité). Avant, elle n'en recevait aucune.
- À la naissance d'une tendance, les vidéos publiées des 3 derniers jours qui y correspondent lui sont rattachées.

### 5. Retrait

Le résumé Discord de 20 h liste aussi les tendances créées dans la journée, avec le modèle qui les a écrites. Pour en retirer une : la dépublier dans NocoDB (`published` à faux).

## Essais du 3 décembre 2026 (sujets réels de production)

Sur une base locale, avec les 28 sujets confirmés des dernières 48 h :
- 3 sujets ont ravivé une tendance existante (Ada Fass ×2, Thiaroye) ; 4 statuts ont changé ;
- candidats : beach soccer (10 sources), fuite de documents militaires (6), CAF Awards (6) ;
- Ollama refuse la fuite de documents (charte), rattache le beach soccer à la tendance existante, et invente « Real Madrid » pour les CAF Awards : brouillon refusé par l'app ;
- un brouillon fidèle « CAF Awards 2026 » est publié et la vidéo correspondante y est liée.

Qualité d'Ollama : correcte avec la consigne stricte (étapes, exemple, faits tirés des titres), mais il se trompe parfois et dépasse les formats. Le contrôle des faits est indispensable. Si la qualité déçoit en production, ajouter une clé OpenRouter dédiée.

## Risques

| Risque | Mitigation |
| --- | --- |
| Erreur de contexte culturel publiée | Faits limités aux titres, contrôle des noms et chiffres, plafond 3 par jour, résumé de 20 h, retrait en un clic |
| Sujet sensible publié par erreur | Liste de mots sur le brouillon et les sources : un sujet sensible n'est jamais publié sans curateur |
| Sujet confus (titres de deux sujets fusionnés) | L'IA doit trouver le sujet majoritaire ; contrôle des faits ; doublon détecté sur le titre proposé |
| Ollama occupé ou en panne | Attente 10 min, puis OpenRouter si clé, sinon le sujet est repris au passage suivant (48 h) |
| Statut d'une tendance manuelle écrasé | Documenté ; la règle est la même pour toutes |

## Pas encore fait

- Rédaction sans modèle, en alternative ou en secours : gabarit rempli à partir des titres (mots du sujet, nombre de sources, catégorie), éventuellement dans un workflow n8n. Moins lisible, mais sans risque d'invention.
- Charte V2 adoptée et construite le 3 décembre 2026 (voir plus haut).
- Mesurer après une semaine (KEBE-43) : tendances créées, retirées, refus par motif.
