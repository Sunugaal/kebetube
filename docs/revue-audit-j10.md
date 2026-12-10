# L'audit externe, 10 jours après (10 décembre 2026)

L'audit « sans filtre » (5 hypothèses risquées, rétention, monétisation, lancement, risques juridiques, périmètre) est la revue Gemini du 30 novembre 2026. Elle a déjà été arbitrée point par point dans le [PRD](./PRD.md), section « Revue externe et arbitrages ». Ce document ne refait pas cet arbitrage. Il compare ce qui avait été décidé ce jour-là avec ce qui existe le 10 décembre, puis il liste ce qu'il reste à décider.

## Le constat principal

Le PRD prévoyait de valider les hypothèses en 7 jours sans code avant la phase 2 (« Phase 0 »). Le 10 décembre :

- les phases 1, 2 et 3 sont livrées : catalogue, tendances, partage, Postgres, NocoDB, réactions, formulaire « Proposer », collecte YouTube, TikTok (Apify) et X, publication automatique, tendances rédigées par un modèle ;
- la phase 0 n'a pas commencé : KEBE-19 (heure du briefing), KEBE-20 (chaîne WhatsApp et 50 proches) et KEBE-21 (10 jours de briefing) sont toujours en Backlog ;
- KEBE-22 (consulter un juriste sénégalais) est aussi en Backlog ;
- le site répond publiquement (`noindex`, pas d'annonce), Umami est en place, aucun bilan d'audience n'a été fait (KEBE-49).

Autrement dit, le risque n°1 de l'audit (« les gens ne quittent pas WhatsApp pour un lien web ») n'a jamais été testé, alors que tout le reste a été construit autour de lui. La bonne nouvelle : la phase 0 ne demande plus rien à coder. La carte image pour les statuts (`/api/card/trend/[slug]`), les aperçus WhatsApp et les tendances publiées chaque jour existent déjà.

## Point par point

| Point de l'audit | Décision du 30 novembre | État le 10 décembre | Écart |
| --- | --- | --- | --- |
| 1. On ne quitte pas WhatsApp pour un lien web | Risque n°1, test en phase 0 | Non testé ; carte image et aperçus prêts | **Majeur** : l'hypothèse qui conditionne tout le reste reste ouverte |
| 2. RSS et YouTube arrivent 12 à 24 h après TikTok et X | À mesurer en phase 0 | Non mesuré, mais compensé : TikTok par Apify, X, palmarès YouTube SN, vélocité des chaînes | Partiel : la réponse a été construite sans mesurer le problème. Le taux « sujets majeurs repérés avant 14 h » reste inconnu |
| 3. Le contexte vaut-il plus que la vidéo brute ? | Test en phase 0 | Non testé. Les tendances sont désormais écrites par un modèle | Le risque nommé par l'audit (« remplissage IA ignoré ») porte maintenant sur des textes automatiques. Seuls les partages réels le trancheront |
| 4. Épuisement des 2 curateurs | Rythme fixe, 5 tendances au plus | Traité par l'automatisation : publication automatique YouTube, tendances automatiques, rejet après 72 h | Bien traité. Le risque a changé de nature : il est passé de la charge de travail à la responsabilité éditoriale |
| 5. Envois ouverts = spam | Départ par un numéro WhatsApp, mesurer 50 envois | Formulaire ouvert et partage depuis TikTok construits ; publication toujours validée par un curateur | Écart assumé. Les 50 premiers envois n'ont pas été analysés |
| Briefing du soir à heure fixe | Retenu, 19 h 30 | Heure pas encore choisie (KEBE-19). Le résumé de 20 h existe, mais il est réservé aux curateurs | Le déclencheur d'habitude n'existe pas côté public |
| Réactions « Validé / Polémique / Déjà vu » | Phase 2 | Livrées (`ReactionBar`) | OK |
| Rattrapage pour la diaspora | Retenu | Pas encore livré | Phase 4, cohérent |
| Responsabilité pénale (fausses nouvelles, diffamation) | Juriste avant l'ouverture publique | Juriste non consulté. Entre-temps : actualité politique couverte (charte V2), religion passée en « libre » le 6 décembre, publication automatique | **L'exposition a augmenté** depuis l'audit, alors que la protection prévue n'est pas en place |
| Lignes rouges politique et religion | Les deux camps, aucun parti pris | Politique : sensible, validée par un curateur, ton neutre contrôlé. Religion : libre, donc publication automatique possible **sans le contrôle de ton** (réservé aux sujets sensibles) | Point à revoir : voir ci-dessous |
| Ne jamais réhéberger les vidéos | Déjà le cas | Toujours le cas ; Apify ne lit que des métadonnées | OK |
| Monétisation par sponsoring | Quand l'audience sera prouvée | Rien à faire avant l'audience | OK |
| Une seule page de 5 à 7 tendances | Rejeté | Pages par tendance et par vidéo | OK, toujours justifié par les aperçus WhatsApp |

## Ce que l'audit voit juste, et ce qu'il surestime

**Juste.** La distribution est le vrai sujet, pas la collecte. Kebetube est aujourd'hui une très bonne machine à produire des tendances que personne ne reçoit encore. Chaque nouvelle source ou garde-fou améliore une offre dont la demande n'est pas prouvée.

**En partie dépassé.** L'audit imagine un média tenu à la main par deux bénévoles. Kebetube est devenu un pipeline automatique. La critique « burnout à la semaine 3 » ne tient plus vraiment. Elle est remplacée par un risque plus sérieux : des publications automatiques, sur un site public, au nom du propriétaire, avant l'avis du juriste.

**Non vérifié.** « 80 % des polémiques naissent sur TikTok et X », les CPM de 0,20 à 0,50 €, le prix d'un sponsoring (150 à 400 € par semaine) et le seuil de 25 % de clics sont des ordres de grandeur sans source. Les seuils de la phase 0 sont utiles comme critères d'arrêt, pas comme vérités.

## À décider (propriétaire)

1. **Lancer la phase 0 maintenant, avec ce qui existe.** Choisir l'heure (KEBE-19), créer la chaîne WhatsApp, puis publier 10 jours de suite les tendances du jour et leur carte image. Aucun code. Les liens portent déjà Umami : le taux de clic se lit sans outil de plus.
2. **Geler les nouvelles fonctions de collecte jusqu'au résultat de la phase 0.** Seuls les correctifs passent. Si les clics restent sous le seuil, il faut repenser le produit (contenu natif WhatsApp ou TikTok plutôt qu'un site), pas ajouter des sources.
3. **Religion.** La décision du 6 décembre est révisable. Deux options :
   - garder la religion en « libre », mais lui appliquer le contrôle de ton neutre des sujets sensibles (petit changement dans l'app) ;
   - la remettre en « sensible » jusqu'à l'avis du juriste.

   L'audit cite les campagnes de signalement coordonnées comme un risque d'existence pour le domaine et les comptes.
4. **Juriste (KEBE-22) avant toute promotion publique**, chaîne WhatsApp comprise si elle dépasse le cercle des proches.
5. **Indicateurs d'arrêt écrits à l'avance** : taux de clic depuis WhatsApp, lecteurs revenus au moins 3 jours par semaine (indicateur du PRD), part de visites diaspora. Ils servent à décider de continuer ou de pivoter à la fin de la phase 0.
