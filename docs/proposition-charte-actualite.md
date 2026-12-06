# Proposition : charte V2 « actualité neutre »

Rédigée le 3 décembre 2026 à la demande du propriétaire. Statut : **adoptée par le propriétaire le 3 décembre 2026**, construite le même jour (collecte, ingestion des vidéos, tendances automatiques). Remplace la [charte éditoriale V1](./PRD.md#deuxième-revue-et-charte-éditoriale).

## Pourquoi changer

La charte V1 exclut toute l'actualité politique, judiciaire et sécuritaire. La collecte applique une liste de mots (Sonko, ministre, tribunal, armée, migrants…), et un sujet qui contient l'un d'eux disparaît. Le 3 décembre 2026, une fuite de documents militaires, confirmée par 6 sources, a ainsi été écartée.

Le propriétaire veut que Kebetube soit **neutre**, pas muet : si le Sénégal en parle, c'est une tendance. Ce qui doit être encadré, c'est la façon d'en parler, pas le sujet.

## Principe

Kebetube raconte **ce qui fait parler**, pas qui a raison. On distingue désormais trois niveaux au lieu de deux :

| Niveau | Exemples | Ce que fait Kebetube |
| --- | --- | --- |
| **Libre** | Musique, danse, cinéma, humour, expressions, gastronomie, diaspora, football, lutte, séries, événements culturels, événements religieux (depuis le 6 décembre 2026) | Publication automatique possible (règles actuelles) |
| **Sensible** | Politique, institutions, justice, armée et sécurité, économie publique (budget, FMI), migration, accidents et drames collectifs | La collecte les garde. L'IA rédige un brouillon, mais **un curateur valide** avant toute publication |
| **Interdit** | Contenus intimes ou humiliants, vie privée de particuliers, victimes ou mineurs identifiés, appels à la haine (ethnie, confrérie, religion), rumeur sans source fiable | Jamais publié, même par un curateur |

Un sujet sensible n'est donc plus jeté, mais il n'est jamais publié sans un humain. C'est l'esprit d'origine de Kebetube (« personne ne publie directement ») appliqué là où le risque est réel.

## Règles d'écriture d'une tendance sensible

Elles s'appliquent au brouillon de l'IA comme au curateur :
1. **Les faits, attribués** : « selon plusieurs médias », « le ministère affirme », « l'armée n'a pas réagi ». Pas de verdict, pas d'adjectif qui juge (« scandaleux », « honteux »).
2. **Titre descriptif** : « Fuite de documents de l'armée : ce que l'on sait », plutôt que « L'armée humiliée ».
3. **Les deux camps** quand il y a controverse : la position de chacun, en une phrase, sans arbitrer.
4. **Présomption d'innocence** : une personne mise en cause n'est jamais présentée comme coupable ; pas de nom d'un particulier mis en cause.
5. **Sources multiples** : au moins 5 sources (règle actuelle des tendances automatiques), dont au moins 2 médias identifiés. Un sujet porté par les seuls réseaux sociaux reste une rumeur.
6. **Pas de vidéo choc** : les vidéos rattachées passent toutes par un curateur (pas de publication automatique de vidéo sur un sujet sensible).

## Ce que ça change dans l'app

| Où | Aujourd'hui | Avec la V2 |
| --- | --- | --- |
| Liste de mots de la collecte | Un seul niveau : le sujet disparaît | Deux listes : **sensible** (le sujet est gardé et marqué `sensitive`) et **interdit** (le sujet disparaît) |
| Vidéos | Publication auto si confirmée ; sinon en attente | Vidéo sur un sujet sensible : toujours en attente d'un curateur |
| Tendances automatiques | Sujet hors charte : marqué `ignored` | Sujet sensible : brouillon créé **non publié**, signalé dans le résumé de 20 h (« à valider ») ; sujet interdit : `ignored` |
| Consigne de l'IA | Refuse politique, armée, justice | Rédige les sujets sensibles avec les règles d'écriture ci-dessus ; refuse seulement l'interdit |
| Vérification des faits | Noms et chiffres présents dans les sources | Inchangée, plus une liste de mots qui jugent, refusés dans un brouillon sensible |
| Plafond | 3 tendances automatiques par jour | Inchangé ; au plus 2 brouillons sensibles par jour, pour ne pas noyer les curateurs |

Les sujets écartés depuis le lancement (comme la fuite de documents) peuvent être remis en attente un par un si le propriétaire le souhaite.

## Risques

| Risque | Mitigation |
| --- | --- |
| Diffamation, fausse nouvelle | Validation humaine obligatoire, faits attribués, présomption d'innocence, faits limités aux sources |
| Requalification en « entreprise de presse en ligne » (Code de la presse de 2017, révision annoncée) | Déjà signalé dans le PRD : **avis d'un juriste sénégalais avant l'ouverture publique**, plus nécessaire encore avec l'actualité |
| Perception partisane | Les deux camps, aucun commentaire, même traitement pour tous les bords |
| Charge des curateurs | 2 brouillons sensibles par jour au plus ; le reste suit le circuit automatique |
| Sujets religieux | Rangés dans « sensible » le 3 décembre, passés en « libre » le 6 décembre 2026 par le propriétaire (« on changera si besoin »). Les appels à la haine (confrérie, religion) restent interdits |

## Alternative écartée

Publier automatiquement l'actualité, avec les seules règles d'écriture. C'est plus rapide, mais un modèle de 4 milliards de paramètres qui se trompe sur une affaire judiciaire engage Kebetube. On pourra rouvrir la question après un mois de brouillons validés, avec les chiffres : brouillons corrigés, refusés ou publiés tels quels.

## Décisions du propriétaire (3 décembre 2026)

| Question | Décision |
| --- | --- |
| Trois niveaux (libre, sensible, interdit) | Oui |
| Validation humaine pour le sensible | Oui |
| Fuite de documents militaires comme premier essai | Oui |
| Religion (6 décembre 2026) | Libre : publication automatique possible, révisable |
| Juriste | Tâche Plane KEBE-22 complétée : faire valider la charte V2 avant l'ouverture publique |
