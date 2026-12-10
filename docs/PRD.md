# PRD — Kebetube v0.2 : vidéos, tendances et partage

> Version figée du PRD au moment de la PR de la phase 1. La version vivante (commentable, avec le schéma) est le document Claude Docs du projet.

Nov 30, 2026 · @Babacar GUEYE

Kebetube réunit YouTube et TikTok autour des tendances sénégalaises, pour le public au Sénégal et dans la diaspora. Les vidéos s'obtiennent gratuitement (oEmbed, RSS, API YouTube). Les tendances TikTok et X, elles, n'ont aucun accès gratuit : Kebetube doit donc produire ses propres signaux (liens envoyés, recherches, partages) et une IA les transforme en propositions qu'un curateur valide.

## Problème et objectif

La v0.1 tourne sur 12 vidéos factices. La v0.2 doit devenir l'endroit où un Sénégalais, à Dakar ou à Paris, comprend ce qui buzze : les tendances du moment, leurs vidéos YouTube et TikTok, leur contexte, et un moyen de les partager en un geste. Les utilisateurs nourrissent eux-mêmes les tendances (liens envoyés, recherches).

Contraintes :

- **0 € d'API** et aucun quota bloquant au volume visé (quelques dizaines de vidéos par semaine).
- **Conforme aux CGU** des plateformes : on intègre (embed) les vidéos, on ne les télécharge ni ne les rediffuse.
- **Réversible** : la source est isolée derrière `src/lib/data.ts`, donc on peut changer d'option sans toucher aux pages.

Succès de la v0.2 :

- 30 vraies vidéos (YouTube et TikTok) et 5 tendances publiées, toutes avec contexte.
- Ajouter une vidéo prend moins de 5 minutes à un curateur.
- Partager une vidéo ou une tendance sur WhatsApp affiche un aperçu avec image et titre.
- Phase 2 : au moins 1 vidéo sur 5 publiées vient d'un envoi utilisateur (cible à confirmer).

## Options comparées

Deux sources sont gratuites, sans clé et sans quota : le flux RSS des chaînes YouTube et l'oEmbed YouTube/TikTok. L'API YouTube officielle est gratuite aussi ; ses quotas ne gênent qu'une recherche intensive, que nous n'utiliserons pas.

| Source | Coût | Limite | Ce qu'elle donne | Fiabilité / CGU | Verdict |
| --- | --- | --- | --- | --- | --- |
| Flux RSS YouTube (`/feeds/videos.xml?channel_id=…`) | 0 €, sans clé | Aucun quota ; 15 dernières vidéos par chaîne | Titre, miniature, date, vues | Non documenté, panne signalée en févr. 2026 ; public et autorisé | **Oui** : découverte |
| oEmbed YouTube | 0 €, sans clé | Aucun quota publié | Titre, auteur, miniature, code d'intégration | Standard, stable depuis des années | **Oui** : fiche d'une vidéo |
| oEmbed TikTok | 0 €, sans clé | Aucun quota publié | Titre, auteur, miniature, code d'intégration | Endpoint officiel TikTok pour l'intégration | **Oui** : vidéos TikTok |
| API YouTube Data v3 | 0 €, clé Google | 10 000 unités/jour ; `search.list` limité à 100 appels/jour depuis juin 2026 ; `videos.list` = 1 unité | Stats complètes, durée, tendances par pays (`chart=mostPopular`, `regionCode=SN`) | Officiel | **Plus tard** : tendances SN et stats |
| oEmbed Instagram | Clé Meta requise | App Meta + revue | Intégration | Officiel mais lourd à obtenir | **Non** pour la v0.2 |
| API X (Twitter) | Payante | — | Les réactions des « twittos » | Officiel | **Non** : réactions sélectionnées à la main |
| Scraping (yt-dlp, scrapers TikTok) | 0 € | Blocages, casse souvent | Tout | Contraire aux CGU | **Non**, sauf l'exception Apify ci-dessous |

Ce qu'aucune source gratuite ne fournit : le contexte culturel, la catégorie et les réactions. Ils viennent forcément d'un humain (ou d'un brouillon IA relu), et c'est ce qui différencie Kebetube.

## Tendances : d'où elles viennent

Aucune API gratuite ne donne les tendances TikTok ou X au Sénégal : l'API Research de TikTok est réservée aux chercheurs, l'API X est payante, et le TikTok Creative Center ne couvre pas le Sénégal (en Afrique : Égypte et Afrique du Sud seulement). Mais plusieurs sources gratuites et vraiment sénégalaises existent : on les automatise avec n8n et une IA en extrait les sujets.

| Signal | Source | Gratuit | Ce qu'on en fait |
| --- | --- | --- | --- |
| Recherches qui montent au Sénégal | Google Trends, flux RSS `trends.google.com/trending/rss?geo=SN` (10 dernières tendances + articles liés) | Oui, sans clé | Sujets candidats, plusieurs fois par jour (couverture du Sénégal à vérifier) |
| Actualité sénégalaise | Flux RSS des médias (Seneweb, Senego, Dakaractu, APS…, liste à valider) | Oui | L'IA extrait personnes, lieux, événements → sujets candidats |
| Chaînes YouTube sénégalaises suivies | Flux RSS YouTube : titres des nouvelles vidéos | Oui | L'IA déduit thèmes et sujets des titres ; vidéos vers la boîte à trier |
| Vidéos populaires au Sénégal | API YouTube `chart=mostPopular&regionCode=SN` (1 unité/appel) | Oui | Boîte à trier, chaque jour |
| Comptes TikTok suivis, sujets X | Veille humaine (vous deux) + liens envoyés | Oui, manuel | Création ou mise à jour d'une Tendance |
| Liens envoyés par les utilisateurs | Formulaire « Proposer une vidéo » | Oui | Plusieurs envois sur le même sujet = tendance probable ; c'est notre accès indirect à TikTok et X |
| Recherches, vues, partages | Kebetube | Oui | Recherche sans résultat = contenu à trouver ; classement |

Un sujet confirmé par au moins deux sources différentes (ex. Google Trends + un média + des envois) remonte en tête de la boîte à trier. Reddit est écarté : trop peu de contenu sénégalais.

**TikTok sans scraping (décision du 1er décembre 2026).** L'oEmbed TikTok ne donne plus titre, auteur ni miniature. Trois briques officielles le remplacent : (1) une page de veille privée, protégée par un mot de passe commun aux curateurs, avec les profils suivis intégrés (jusqu'à 10 vidéos récentes chacun) ; (2) le partage direct depuis l'application TikTok vers le formulaire (Android, Kebetube installé) ; (3) un contrôle d'existence par le lecteur officiel (erreur 1001). Rien n'est extrait de ces intégrations ni publié sans curateur. Les profils et hashtags ne sont pas montrés au public : leur contenu change sans contrôle.

**Collecte automatique TikTok : exception Apify (2 décembre 2026).** Aucune API TikTok officielle ne le permet : la Research API est réservée aux universités américaines et européennes, la Commercial Content API aux publicités de l'UE, et la Display API ne lit que les comptes des créateurs qui la connectent (piste écartée pour l'instant). Le palmarès « Tendances » de YouTube Sénégal (API officielle, 1 unité par passage) entre dans la collecte à la place : beaucoup de clips viraux sur TikTok y sont aussi. Détails dans `docs/phase3-collecte.md`.

Le propriétaire autorise malgré tout une collecte TikTok par Apify (`clockworks~tiktok-scraper`), seule exception à la règle « pas de scraping » :
- plan gratuit d'Apify (5 $ de crédit par mois), plafond de 0,50 $ par passage, un passage par jour à 12 h (Dakar) ;
- 15 comptes suivis, 2 vidéos par compte, 3 propositions au plus par jour, en `pending` ;
- elle partage la limite de 15 vidéos en attente avec la collecte YouTube ;
- seules des métadonnées sont lues (lien, légende, compteurs), la lecture passe par le lecteur officiel et un curateur publie.

Risques acceptés : conditions d'utilisation de TikTok, panne si l'outil Apify casse, coût si le plan change. Si le crédit gratuit ne suffit plus ou si TikTok bloque l'outil, on arrête plutôt que de payer.

**Modèle.** Une *Tendance* = un titre, ses hashtags (#…), un court contexte, un statut (montante, au pic, retombée) et ses vidéos liées, YouTube et TikTok mélangées. Une vidéo peut appartenir à plusieurs tendances. Chaque tendance a sa page `/tendances/<slug>`, partageable.

**Classement (hypothèse à régler).** Score = (envois × 3 + partages × 2 + recherches + vues / 100), divisé par deux toutes les 48 h. Simple, explicable, ajustable quand on aura de vraies données.

## IA

L'IA prépare, l'humain publie : rien ne sort sans validation d'un curateur, parce qu'une erreur de contexte culturel coûte plus cher qu'un retard. Exception décidée le 3 décembre 2026 : les tendances nées d'un sujet confirmé par 5 sources sont publiées directement, sous les garde-fous du [PRD tendances automatiques](./prd-tendances-auto.md).

| Tâche | Entrée | Sortie | Validation |
| --- | --- | --- | --- |
| Brouillon de contexte | Titre, description, transcription si disponible | Label + 2 à 4 points de contexte | Curateur corrige puis publie |
| Tags et rattachement | Vidéo + liste des tendances actives | Catégorie, hashtags, tendance(s) suggérée(s) | Curateur accepte ou refuse |
| Détection de tendances | Sujets confirmés par 5 sources ou plus | Tendance complète (titre, résumé, contexte, hashtags) | Publiée directement après contrôle par l'app, retrait au vu du résumé de 20 h (décidé le 3 décembre 2026, [PRD tendances automatiques](./prd-tendances-auto.md)) |
| Traduction | Contexte en français | Version wolof et anglaise | Relecture par un locuteur |
| Recherche intelligente | Requête de l'utilisateur (orthographe wolof variable) | Vidéos et tendances correspondantes | Automatique |

**Coût.** Contrairement aux sources vidéo, l'IA n'est pas gratuite. Au volume visé (quelques centaines de vidéos par mois), le coût reste faible, mais il faut un plafond mensuel et un budget décidé avant la phase 4.

## Curation et modération

Vous deux ne traitez que ce que la machine et la communauté ne savent pas trancher. Le levier principal : **le contexte s'écrit par tendance, pas par vidéo**, soit 5 à 10 textes par semaine au lieu de plusieurs dizaines.

| Qui | Fait | Ne fait pas |
| --- | --- | --- |
| Vous deux | Créer et valider les tendances (titre, contexte) ; veille TikTok et X ; trancher les cas douteux et signalés ; masquer une vidéo publiée automatiquement si besoin | Relire chaque vidéo |
| IA (lancée par n8n ou le VPS) | Rattacher chaque vidéo à une tendance, proposer catégorie et hashtags ; rédiger une tendance à partir d'un sujet confirmé par 5 sources ; score de risque de modération | Publier une tendance hors charte ou avec un fait absent des sources |
| Communauté | Envoyer des liens, voter « c'est tendance », signaler ; avec un compte : proposer une correction de contexte | Modifier directement le contenu |
| Automatique | Vérifier que le lien est valide, public, intégrable et pas en double ; publier les vidéos YouTube collectées les plus sûres (voir ci-dessous) | Publier une proposition du public, ou le TikTok d'un créateur jamais validé |

**Publication automatique (décidée le 3 décembre 2026).** Le propriétaire était devenu le goulot : 15 vidéos en attente bloquaient les deux collectes. La collecte YouTube publie donc directement une vidéo confirmée par au moins une autre source ou classée dans le top 20 des tendances YouTube Sénégal, de moins de 7 jours et pas en langue étrangère. Le serveur applique les garde-fous : 6 publications automatiques par jour au plus, jamais une vidéo qu'un curateur a rejetée ou masquée, jamais TikTok (le lien ne prouve rien sur l'auteur). Un TikTok passe seulement si un curateur a déjà publié à la main une vidéo du même créateur, identifié par le pseudo du lien que la collecte lit chez TikTok via Apify (décidé le même jour ; un lien proposé par le public ne compte jamais). Le reste attend un curateur, et une vidéo collectée en attente depuis plus de 72 h est rejetée pour que la file ne reste jamais pleine. Les curateurs lisent chaque jour la liste de ce qui est parti seul et masquent au besoin. Le gaming reste filtré, sauf en français ou venant d'une chaîne sénégalaise.

**Chaînes suivies qui se renouvellent seules (décidé et fait le 3 décembre 2026).** La liste fixe de chaînes YouTube servait à démarrer. Les chaînes influentes changent d'une semaine à l'autre et personne ne la mettra à jour à la main. Cible : un petit noyau fixe de canaux officiels ou leaders (télévisions, médias, artistes majeurs), plus des chaînes ajoutées automatiquement quand elles apparaissent dans les tendances YouTube Sénégal, et retirées quand elles n'y reviennent plus pendant 30 jours. Les chaînes découvertes doivent être confirmées par une autre source, comme les chaînes d'info. Au réglage d'une semaine (KEBE-43), on retire de la liste fixe les chaînes non officielles qui n'ont rien apporté.

**Parcours d'un lien envoyé**

1. Vérification technique : lien YouTube ou TikTok, oEmbed répond (vidéo publique et intégrable), pas de doublon. Sinon, refus automatique.
2. Anti-abus : captcha invisible et nombre d'envois limité par appareil (identifiant haché, aucune IP stockée en clair).
3. IA : score de risque (haine, violence, contenu sexuel, désinformation, attaque contre une personne privée) et tendance suggérée. Risque faible : publié dans la section « Proposées ». Risque moyen : file d'attente pour vous. Risque élevé : refusé.
4. Communauté : les votes font entrer la vidéo dans la tendance et le feed principal ; 3 signalements (seuil à régler) la masquent automatiquement jusqu'à votre décision.
5. Vous : une notification n8n (e-mail ou Telegram) seulement pour les cas en attente ou signalés.

**Comptes facultatifs.** Sans compte : regarder, partager, envoyer, voter et signaler, avec des limites. Avec compte : une réputation. Les envois d'un compte fiable passent sans attente et ses votes pèsent plus.

## Architecture

L'app reste fine : elle affiche, partage et reçoit les envois. Tout ce qui tourne en tâche de fond (collecte, IA, modération, alertes) vit dans n8n, modifiable sans redéployer l'app.

| Brique | Rôle | Hébergement |
| --- | --- | --- |
| App Next.js | Pages, partage, recherche, formulaire d'envoi, votes, page `/admin` minimale | Conteneur Docker sur votre VPS, déployé par Coolify |
| Base Postgres | Vidéos, tendances, envois, votes, signalements, journal des recherches | Conteneur Postgres sur Coolify, sauvegardes automatiques ; l'app n'y accède que via `lib/data.ts` |
| n8n | Workflows planifiés et webhooks | VPS (Coolify) |
| IA | Appelée par n8n | API payante, plafond mensuel |

**Workflows n8n**

1. *Collecte* (toutes les 2 à 3 h) : RSS des médias, Google Trends SN, RSS des chaînes YouTube → l'IA extrait les sujets → sujets candidats.
2. *Top YouTube SN* (1 fois par jour) : vidéos populaires → boîte à trier.
3. *Modération* (webhook appelé par l'app à chaque envoi) : vérifications, score IA, statut.
4. *Rattachement* : tendance suggérée, hashtags, brouillon de contexte.
5. *Alertes* : cas en attente ou signalés → e-mail ou Telegram.
6. *Santé* (1 fois par semaine) : vidéos supprimées ou non intégrables → masquées.

n8n écrit dans la base via une route API de l'app protégée par clé, pas en direct : les règles de validation restent à un seul endroit.

## Revue externe et arbitrages

Une revue critique (Gemini, 30 novembre 2026) pointe le risque principal : **les gens restent dans WhatsApp**, souvent avec des forfaits WhatsApp ou TikTok illimités mais peu de data pour le web. On garde le produit, mais la distribution passe d'abord par WhatsApp, et on valide les hypothèses en 7 jours sans code avant la phase 2.

Bilan au 10 décembre 2026 (phase 0 jamais lancée, exposition juridique en hausse) : [L'audit externe, 10 jours après](./revue-audit-j10.md).

| Point soulevé | Verdict | Ce que ça change |
| --- | --- | --- |
| Les gens ne quittent pas WhatsApp pour un lien web | Retenu, risque n°1 | Carte image téléchargeable par tendance, prête pour les statuts WhatsApp (l'image d'aperçu existe déjà) ; pages très légères ; test en phase 0 |
| RSS et YouTube arrivent 12 à 24 h après TikTok et X | Retenu, à mesurer | Mesure en phase 0 ; la veille TikTok et les suggestions restent essentielles |
| Le contexte vaut-il plus que la vidéo brute ? | Hypothèse à tester | Contexte en 3 lignes avec un angle clair ; test en phase 0 |
| Épuisement des 2 curateurs | Retenu | Rythme fixe : 1 briefing par jour, 5 tendances actives au maximum |
| Envois ouverts = spam, arnaques, règlements de comptes | Retenu en partie | Objectif inchangé (ouvert à tous), mais départ par un numéro WhatsApp « Suggérer un sujet » trié à la main ; on mesure 50 envois avant de construire la modération automatique (à confirmer) |
| Rendez-vous fixe du soir | Retenu | Briefing quotidien à 19 h 30 Dakar (20 h 30 Paris) |
| Réactions « Validé / Polémique / Déjà vu » | Retenu | Phase 2, à la place des commentaires |
| Rattrapage pour la diaspora | Retenu | Rubrique « Ce que tu as raté cette semaine » |
| Responsabilité pénale (fausses nouvelles, diffamation, contenus intimes) | Retenu, à vérifier avec un juriste | Aucun envoi publié sans contrôle humain au début ; bouton « Retirer ma vidéo » ; politique : présenter les arguments des deux camps |
| Ne jamais réhéberger les vidéos | Déjà le cas | Lecteurs officiels uniquement ; seule la miniature TikTok est stockée |
| Collecte en continu inutile | Retenu en partie | Collecte n8n 2 fois par jour (11 h et 18 h) ; Google Trends gardé comme signal faible, évalué en phase 0 |
| Back-office type Google Sheet | Retenu dans l'esprit | Le script en ligne de commande ne convient pas à une curatrice non développeuse : interface sans code (NocoDB auto-hébergée sur Coolify, branchée sur Postgres) en phase 2 |
| Une seule page listant 5 à 7 tendances | Rejeté | On garde une page par tendance et par vidéo : ce sont elles qu'on partage et qui produisent les aperçus WhatsApp |

## Lancement et monétisation

On lance par WhatsApp et par les créateurs, pas par le référencement ni la publicité payante. Les revenus viendront du sponsoring direct, pas de la publicité automatique : les tarifs publicitaires sur l'audience sénégalaise sont trop bas pour payer le serveur.

**Lancement (1 000 premiers utilisateurs)**

1. Chaîne WhatsApp Kebetube : briefing de 19 h 30 avec 3 à 5 tendances et la carte image, d'abord diffusé à vos proches, qui le transfèrent dans leurs groupes.
2. Créateurs de 10 k à 80 k abonnés : quand l'un d'eux figure dans une tendance, lui envoyer la capture de sa fiche ; beaucoup la repartagent.
3. Communautés de la diaspora (groupes Facebook, X) : répondre aux fils confus avec le lien de la page tendance, qui résume la chronologie et les vidéos clés.

**Monétisation (quand l'audience est prouvée)**

| Piste | Cibles | Condition |
| --- | --- | --- |
| Sponsoring du briefing ou de la tendance du jour | Transfert d'argent, télécoms, immobilier pour la diaspora, compagnies aériennes | Audience régulière et part de diaspora mesurées |
| Affiliation contextuelle | Billetterie d'événements de la diaspora, eSIM pour voyageurs | Seulement quand le sujet s'y prête |
| Abonnement payant | — | Écarté : l'info généraliste est perçue comme gratuite |

Les chiffres de la revue (tarifs publicitaires, prix d'un sponsoring) sont des ordres de grandeur non vérifiés.

## Deuxième revue et charte éditoriale

Une seconde revue (ChatGPT, 30 novembre 2026) converge avec la première et ajoute trois corrections importantes : la source « vidéos populaires » de YouTube ne vaut plus pour les tendances, le statut juridique est à clarifier, et le périmètre éditorial de la V1 doit exclure la politique conflictuelle.

**Positionnement.** Kebetube est un média de décryptage, pas un agrégateur : « Tout ce qui fait parler le Sénégal, expliqué en 5 minutes ». La tendance est l'entité principale, la vidéo une ressource. Le contexte garde les expressions wolof d'origine, expliquées en français.

| Point | Ce que ça change |
| --- | --- |
| Depuis le 21 juillet 2025, `chart=mostPopular` ne renvoie plus que musique, films et jeux vidéo ([note de Google](https://developers.google.com/youtube/data/revision_history)) | Source « Top YouTube SN » rétrogradée à la musique. On la remplace par la **vélocité** des chaînes suivies : vues par heure d'une vidéo comparées à la moyenne de sa chaîne (1 unité pour 50 vidéos) |
| Statut juridique : risque d'être qualifié d'entreprise de presse en ligne (article 178 du Code de la presse de 2017, révision annoncée le 24 novembre 2026) | À vérifier avec un juriste sénégalais avant l'ouverture publique (chiffres et articles cités par la revue, non vérifiés) |
| « Tout le monde propose, personne ne publie directement » | Rejoint la première revue : les envois restent ouverts à tous, la publication passe toujours par vous. L'IA ne publie jamais seule |
| Score algorithmique, votes, comptes | Reportés : classement simple par statut et date en V1 |
| Rendez-vous quotidien + « Depuis ta dernière visite » + récap du dimanche | Retenus ; « Depuis ta dernière visite » peut fonctionner sans compte (mémoire du navigateur) |
| Indicateur principal | Nombre de lecteurs qui reviennent au moins 3 jours différents par semaine |
| 3 tendances par jour au départ, édition réduite possible | Retenu : budget cible d'environ 1 h par jour à deux |

**Charte éditoriale V1** (remplacée le 3 décembre 2026 par la [charte V2 « actualité neutre »](./proposition-charte-actualite.md) : l'actualité politique, judiciaire et sécuritaire est couverte, toujours validée par un curateur)

| Thème | Règle |
| --- | --- |
| Musique, danse, cinéma, humour, expressions, gastronomie, diaspora, football, lutte | Autorisé |
| Événements religieux et culturels | Validation renforcée |
| Actualité politique conflictuelle, rivalités confrériques, scandales privés et accusations | Hors V1 |
| Vidéos intimes ou humiliantes | Interdit |

## Suivi des partages

Savoir ce que devient un lien partagé est faisable et utile, mais sans identifier les personnes. On saura combien de gens un partage a amenés et d'où, pas qui ils sont.

- **Sans compte (phase 2).** Chaque partage reçoit un code court anonyme ajouté au lien (`?p=k7x2`), rattaché à l'appareil du partageur. Kebetube compte les ouvertures, les lectures lancées et le pays approximatif (déduit à la volée, aucune IP stockée). Le partageur voit : « Ton partage a été ouvert 12 fois, 5 lectures, Sénégal et France ».
- **Ce que ça apporte.** La mesure réelle de la viralité (combien de nouveaux visiteurs amène chaque partage), un classement des meilleurs partageurs (« ambassadeurs ») à mettre en avant, et le chiffre qui convaincra les sponsors.
- **Ce qu'on ne fait pas.** Montrer au partageur *qui* a regardé. TikTok le peut parce que les deux personnes sont connectées à leur compte. Chez nous, ce serait du suivi de personnes sans leur accord, contraire à la loi sénégalaise sur les données personnelles et au RGPD, et risqué pour la confiance. À reconsidérer seulement avec des comptes (phase 4) et l'accord explicite du destinataire.

## Recommandation

On choisit un pipeline **curation-first** : un humain décide quelles vidéos entrent, et les outils gratuits remplissent le reste. On n'a besoin d'aucune clé d'API avant la phase 3.

*(Schéma dans la version en ligne du PRD : 4 sources gratuites → boîte à trier → IA → curateurs → tendances publiées → partage ; les signaux d'usage reviennent dans le score.)*

Quatre sources gratuites alimentent une seule boîte à trier. L'IA et les votes rattachent les vidéos aux tendances ; vous deux validez les tendances et tranchez les cas douteux. L'usage des pages publiées (recherches, vues, partages, recherches sans résultat) revient dans le score et indique quoi chercher ensuite.

## Exigences

La phase 1 suffit à lancer : catalogue réel, tendances curées, partage et recherche simple. Les signaux utilisateurs (phase 2) demandent un stockage, donc arrivent juste après.

| Domaine | Exigence | Phase |
| --- | --- | --- |
| Catalogue | Vidéos YouTube et TikTok mélangées dans le même feed, lues dans l'app (`youtube-nocookie`, intégration officielle TikTok) | 1 |
| Tendances | Page par tendance : contexte, hashtags, statut, vidéos liées ; tendances en tête de l'accueil | 1 |
| Partage | WhatsApp d'abord : un lien collé dans WhatsApp affiche image, titre et accroche (balises Open Graph, image 1200×630 légère) ; bouton « Envoyer sur WhatsApp » (lien wa.me pré-rempli) ; bouton Partager natif du téléphone pour TikTok, X et le reste ; hashtags copiables en un geste. Plus tard : une chaîne WhatsApp Kebetube avec le top du jour | 1 |
| Visionnage | Miniature d'abord, lecteur chargé au toucher (économie de données mobiles) ; dates affichées dans le fuseau de l'utilisateur (diaspora) | 1 |
| Recherche | Titres, créateurs, hashtags, tendances ; tolérante aux variantes d'orthographe wolof | 1 (simple), 4 (IA) |
| Proposer une vidéo | Formulaire : lien YouTube/TikTok + tendance suggérée ; anti-spam ; modération avant publication | 2 |
| Signaux | Journal anonyme des recherches ; compteurs de vues, partages et envois ; score de tendance | 2 |
| Langues | Interface et contexte en français ; wolof plus tard | 1 |

**Dehors** : comptes et favoris, commentaires, upload de vidéos, Instagram, application native.

## Phases

Chaque phase livre quelque chose d'utilisable et ne commence que si la précédente a atteint son critère de sortie. Aucun calendrier imposé.

| Phase | Livrable | Dépend de | Critère de sortie |
| --- | --- | --- | --- |
| 0. Tests sans code (7 jours) | Chaîne WhatsApp avec 50 proches et un briefing par jour ; comparaison matin/soir entre la collecte et les statuts WhatsApp ; test avec ou sans contexte ; formulaire de suggestions ; chronométrage du temps de curation | — | Plus de 25 % de clics sur les liens ; au moins 60 % des sujets majeurs repérés avant 14 h ; vous tenez le rythme 10 jours |
| 1. Catalogue, tendances, partage | Script `add-video` (oEmbed YouTube + TikTok) ; entité Tendance et ses pages ; lecteur TikTok ; aperçus WhatsApp + bouton d'envoi ; recherche simple — **livrée** | — | 30 vidéos réelles, 5 tendances, un lien partagé sur WhatsApp affiche un bel aperçu |
| 2. Base, back-office, communauté | Postgres derrière `lib/data.ts` ; interface d'édition sans code (NocoDB) ; carte image téléchargeable pour les statuts ; réactions Validé / Polémique / Déjà vu ; suggestions par WhatsApp, puis formulaire ouvert si le test de la phase 0 est concluant ; workflows n8n Modération et Alertes | Phases 0 et 1 | Votre épouse publie une tendance sans toucher au code |
| 3. Collecte automatique | Workflows n8n Collecte (11 h et 18 h), Top YouTube SN, Rattachement, Santé ; extraction de sujets par IA | Phase 2 | Chaque matin, la boîte à trier propose des sujets confirmés par au moins deux sources |
| 4. IA avancée et comptes | Brouillons de contexte, recherche intelligente, rattrapage hebdomadaire de la diaspora ; comptes facultatifs et réputation | Phases 2 et 3 | Temps passé par tendance divisé par 2 |

La phase 3 peut passer avant la 2 si l'audience tarde à venir : la collecte automatique ne dépend pas des utilisateurs.

## Risques et mitigations

| Risque | Impact | Mitigation |
| --- | --- | --- |
| Envois de liens abusifs (contenu haineux, choquant, spam, manipulation des tendances) | Réputation, risque juridique | Modération avant publication ; anti-spam (captcha invisible) ; limite d'envois par appareil ; bouton signaler |
| L'IA se trompe sur le contexte culturel | Perte de confiance | Aucune publication sans curateur ; ton prudent dans les brouillons |
| Journal des recherches = données personnelles | Conformité (RGPD pour la diaspora en Europe, loi sénégalaise sur les données personnelles) | Pas de compte ni d'IP stockée ; requêtes agrégées ; mention dans `/privacy` |
| Tendances TikTok/X sans API | Kebetube en retard sur un buzz | Veille humaine quotidienne ; les envois des utilisateurs signalent les buzz tôt |
| Le flux RSS YouTube change ou tombe (non documenté) | La découverte s'arrête, le site reste en ligne | Repli sur `playlistItems.list` de l'API (1 unité/appel) |
| Vidéo supprimée ou intégration désactivée | Lecteur vide | Vérification oEmbed hebdomadaire ; masquer les vidéos mortes |
| Le contexte devient le goulot d'étranglement | Peu de vidéos publiées | Gabarit court (label + 2 points), puis brouillons IA en phase 4 |
| Réactions copiées depuis X sans accord | Droits, vie privée | Réactions reformulées ou anonymisées, sans nom d'auteur |

## Décisions et questions ouvertes

| Sujet | Décision |
| --- | --- |
| Curateurs | Vous deux (contexte et veille), aidés par l'IA et la communauté |
| Langue | Français seul en v0.2 ; wolof plus tard |
| Sources de départ | 25 chaînes YouTube retenues (onglet Sources de départ) + 21 comptes TikTok ; la religion est couverte par ses grands événements |
| Envois de liens | Ouverts à tous pour proposer ; publication toujours validée par vous (recommandé par les deux revues, à confirmer) |
| Partage | WhatsApp en priorité |
| Hébergement | Tout sur le VPS via Coolify : app, Postgres en conteneur, n8n ; adresse kebetube.dakhine.tech |
| Automatisation | n8n |
| IA | Budget mensuel plafonné |

- [ ] Compléter les sources de départ ([Sources de départ](./sources-de-depart.md)) : créateurs, comptes TikTok, médias à suivre par RSS.
- [ ] Vérifier que Google Trends couvre le Sénégal.
- [ ] Montant du plafond mensuel IA.

- [ ] Statut juridique : consulter un juriste sénégalais avant l'ouverture publique (presse en ligne, responsabilité sur les envois).
- [ ] Confirmer : envois ouverts à tous, mais jamais publiés sans votre validation.
- [ ] Heure du rendez-vous quotidien : 18 h ou 19 h 30 à Dakar.

## Sources

- [Quota Calculator — YouTube Data API](https://developers.google.com/youtube/data/determine_quota_cost) (Google)
- [Revision History — YouTube Data API](https://developers.google.com/youtube/data/revision_history) (Google) : quotas séparés pour `search.list` depuis le 1er juin 2026
- [YouTube RSS feeds](https://feeder.co/knowledge-base/rss-feed-creation/youtube-rss/) (Feeder) : flux non documentés, fonctionnels en septembre 2026
- [All YouTube channel RSS feeds are down](https://www.reddit.com/r/youtube/comments/1r61jpo/all_youtube_channel_rss_feeds_are_down_return_404/) (Reddit) : panne de février 2026

Pages lues via des extraits de recherche. Les oEmbed YouTube et TikTok sont décrits de mémoire et à vérifier en phase 1 : le réseau de l'environnement de développement bloquait youtube.com et tiktok.com.
