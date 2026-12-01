# Phase 3 : santé des vidéos

Chaque lundi à 5 h (Dakar), `n8n/kebetube-sante.json` vérifie par oEmbed les vidéos YouTube publiées et masque (`hidden`) celles qui sont supprimées (404), privées ou non intégrables (401/403). Rien n'est supprimé.

- Une réponse 429, 5xx ou une panne réseau ne prouve rien : la vidéo reste.
- Garde-fou : si aucune vidéo ne répond, ou si plus de 25 % (et plus de 3) sont mortes, le workflow échoue sans rien masquer.
- **TikTok n'est pas vérifié** : son oEmbed répond 200 même pour un identifiant inexistant (constaté le 1er décembre 2026).

Installer : importer le fichier (inactif), remplacer `VOTRE-INSTANCE` dans « Lister » et « Masquer », leur associer l'identifiant *Header Auth* (`Authorization` : `Bearer <KEBETUBE_API_KEY>`). **Jamais sur « Vérifier oEmbed »**, qui enverrait la clé à YouTube. Après une modification de `scripts/sante/core.mjs` : `npm run sante:n8n`.
