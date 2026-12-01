# AGENTS.md — Kebetube

Instructions pour Codex et tout autre agent intervenant sur `Sunugaal/kebetube`.

**Lire [`CLAUDE.md`](./CLAUDE.md) en premier** : il fait foi pour l'architecture, les contraintes produit (CGU, vie privée, curation humaine) et les règles de dépôt public.

## Essentiels
- **Zéro secret ni infra privée** : ce dépôt est public (`Sunugaal/kebetube`). Ne jamais écrire ni committer de tokens, mots de passe, IPs privées ou détails d'exploitation VPS.
- **Branche dédiée** : créer une branche (`feat/...`, `fix/...`, `docs/...`) et ouvrir une PR ; ne pas pousser directement sur `main` sans accord explicite (le push sur `main` déclenche le déploiement en production).
- **Vérification obligatoire avant commit/PR** :
  ```bash
  npm run lint && npm run typecheck && npm test && npm run build
  ```
- **Données isolées dans `src/lib/data.ts`** : conserver le mode repli JSON quand `DATABASE_URL` est absent pour que `npm test` et `npm run build` fonctionnent sans base active.
- **Compatibilité Open Graph (Satori)** : dans `src/lib/og.tsx`, tout `<div>` avec plusieurs enfants doit déclarer `display: 'flex'`.
