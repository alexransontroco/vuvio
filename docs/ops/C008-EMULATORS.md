# C008 — émulateurs Firebase et reprise locale

Projet strictement local : `demo-vuvio-local`. Firebase production n’est pas utilisé.

## Reprise après redémarrage du Mac

Depuis `~/Desktop/vuvio-admin-v2`, exécuter une seule commande :

```bash
./scripts/c008-start-local.sh
```

Le lanceur démarre Vite en HTTPS sur le port 5191 s’il n’est pas déjà accessible, puis lance Auth, Firestore, Functions, Storage et Pub/Sub avec `scripts/c008-emulator.sh`. Celui-ci valide le marqueur de projet de l’export avant import et sélectionne le dernier backup complet `recipe-*` lorsqu’il est plus récent que `current`. L’export de sortie met `current` à jour quand la suite s’arrête normalement.

Application : `https://localhost:5191` sur le Mac; `https://192.168.1.172:5191` depuis un appareil du même Wi-Fi. Le certificat mkcert de `certs/` couvre localhost, 127.0.0.1 et cette IP LAN.

## Sauvegarde et restauration

Créer et valider un export Auth, Firestore et Storage pendant que les émulateurs tournent :

```bash
./scripts/c008-emulator.sh backup
```

Les exports sont stockés sous `~/.local/share/vuvio-c008/data/backups/`, permissions privées, avec un marqueur vérifiant `demo-vuvio-local`. Le démarrage choisit automatiquement le backup complet le plus récent.

Pour restaurer un export précis après l’avoir validé :

```bash
./scripts/c008-emulator.sh restore ~/.local/share/vuvio-c008/data/backups/recipe-YYYYMMDD-HHMMSS
```

Ne jamais supprimer `current` ou les backups avant d’avoir vérifié l’export à restaurer. Les fichiers de comptes et de profils restent locaux et ignorés par Git.

## État vérifié le 23 décembre 2026

- La sauvegarde autorisée du 21/12 à 19:42 a été restaurée après copie préalable de l’ancien `current` et export distinct de l’état Auth récupérable.
- Auth, Firestore, Functions, Storage et Pub/Sub tournent; projet `demo-vuvio-local`.
- Les comptes créateur, spectateur et Warren se connectent; les trois profils Firestore existent. Warren est actif dans `pilots`, slug `warren`.
- La sauvegarde persistante la plus récente est `recipe-20261223-200340`; elle contient Auth, Firestore et Storage, dont 11 objets Storage.
- HTTPS et les proxys LAN Auth, Firestore et Functions répondent depuis l’IP LAN; Storage répond au proxy et ses règles refusent une requête de liste non authentifiée.
- Warren est actif dans `pilots` avec le slug `warren`. Les autres profils de recette sont présents. L’export choisi contient 13 documents `streams`, aucun `activeLives` et aucune inscription événementielle.
- Une vérification P1.b a créé un seul input temporaire via le Functions Emulator avec double opt-in limité au processus : l’ingest de mire a produit un replay Cloudflare prêt (38 s), sa miniature JPEG a été persistée et le replay HLS a été décodé. Le fallback `/streams/{id}/replay-status` sert désormais les documents `streams` publics et continue de protéger les lives non publics. Le test d’attribution spectateur a persisté `creatorRef=warren`.
- Après vérification du replay, cette vidéo et cet input temporaires ont été supprimés. L’inventaire Stream est revenu aux quatre inputs préexistants. Le test Firestore de recette a également supprimé uniquement son stream, ses stats et ses événements temporaires. Aucun email n’a été envoyé.
- L’API Cloudflare Stream, appelée en lecture seule après nettoyage, confirme quatre inputs préexistants. Le double opt-in Cloudflare dans Functions Emulator est maintenant désactivé; aucun appel Cloudflare de mutation n’est possible depuis l’application locale sans activation explicite de cette garde.
- Le harness isolé Firestore/Functions/Pub/Sub a passé 4/4 tests lors de la dernière exécution complète (attribution/déduplication, replay public/privé, invocation du handler planifié, triggers Firestore et emails supprimés). Les tentatives ultérieures ont rencontré un timeout de découverte Functions avant l’exécution des tests; les services alternatifs ont été arrêtés et leurs fichiers temporaires retirés. C008 n’a pas été réinitialisé.
