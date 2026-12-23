# P1.b — Clôture de recette Live Lifecycle

Date : 2026-12-23
Worktree : `~/Desktop/vuvio-admin-v2` — branche `dev`
Firebase : Emulator Suite C008, projet `demo-vuvio-local`
Cloudflare : recette autorisée, ressources temporaires supprimées après inventaire

## Résultat

**NO-GO pour déclarer le cycle Cloudflare/replay complètement validé.** La recette physique a validé diffusion réelle et End Live, mais les enregistrements Cloudflare des inputs testés ne sont pas apparus dans `/live_inputs/{uid}/videos`. L’API a renvoyé zéro vidéo, et aucune vidéo correspondante n’existait dans l’inventaire Stream. Sans vidéo de replay, il est impossible de confirmer lecture, miniature issue de l’enregistrement, statistiques calculées à partir du replay ou recap final complet.

Le blocage est documenté et n’a pas été masqué par un fallback de démonstration. Sur les lives terminés, une ancienne image d’événement (dont l’image de vélo) n’est plus utilisée comme miniature. L’interface montre un placeholder neutre Vuvio pendant le traitement ou quand le replay est indisponible. Elle adopte ensuite `thumbnail` retourné par Cloudflare, sans télécharger de vidéo complète ni augmenter la fréquence de polling existante.

## Vérifications et corrections

- Firestore C008 : les documents de live de recette restent présents; aucun reset ni suppression des événements n’a eu lieu. Deux lives sans vidéo après le délai de grâce sont en état explicite `processing_failed` au lieu de rester indéfiniment `recording`.
- Cloudflare : les quatre inputs préexistants au run sont restés intacts. Quatre inputs créés pour la recette étaient déconnectés et sans vidéo; seuls ces quatre inputs distinctifs ont été supprimés après vérification. Il ne restait aucun UID vidéo de recette à supprimer. Le manifeste local du run recense les UIDs et le résultat de nettoyage sans secret.
- Création de live : le handler enregistre désormais le vrai `streamId` dans la métadonnée Cloudflare, avec transaction de réservation empêchant la création concurrente d’inputs en double.
- Arrêt : `finishStream` conserve/met à jour les statistiques finales sans régression de statut; l’interface borne les opérations secondaires et termine vers le recap même si la lecture de statistiques échoue.
- Attribution : les événements `stream_view_started` des lives immédiats sont maintenant rapprochés depuis `activeLives` quand aucun document `streams` n’existe, validés par `validatePilotAttribution`, dédupliqués et enregistrés avec `creatorRef`.
- WHIP : la session conserve son URL de ressource et l’arrête par DELETE borné à la fermeture.
- Confidentialité : les journaux Cloudflare n’impriment plus l’URL WHIP contenant une clé.

## Tests

- Functions build TypeScript : réussi après les changements de lifecycle et attribution.
- Tests Functions : 10/10 réussis.
- Harness isolé `demo-vuvio-p1b-harness` : 2/2 tests ciblés réussis (attribution immédiate/déduplication; notifications Firestore et emails waitlist supprimés localement). C008 n’a pas été utilisé par ce harness.
- Harness Pub/Sub : les topics locaux sont visibles et une publication est acceptée, mais Firebase Emulator ne déclenche pas l’exécution des fonctions `onSchedule` par publication directe sur le topic. Aucun handler applicatif `onMessagePublished` n’existe. Cette partie n’est donc pas déclarée validée.
- Tests frontend ciblés : 57/57 réussis sur 7 fichiers, incluant la résolution des miniatures et les parcours d’attribution/analytics.
- Build Vite : réussi en 53,98 s. Avertissements de chunks volumineux et de deux ressources statiques non résolues, déjà signalés par Vite.
- `git diff --check` : réussi.

## Mobile Performance — référence avant Globe/UX

La branche `fix/mobile-performance-navigation` (`28a8bcdc`) est entièrement ancêtre de `dev`; aucun commit de cette branche n’est manquant. Les tests fonctionnels mobiles physiques ont été validés précédemment. Mesures comparatives faites ici sous Chrome headless, 390×844, HTTPS, avec requêtes réseau externes bloquées :

| Parcours | Mesures observées | Lecture |
|---|---:|---|
| Exploration seule après chauffe, 5 swipes | 467, 137, 102, 110, 230 ms | swipe médian 137 ms; 8 long tasks, maximum 223 ms |
| Routes froides / lazy | jusqu’à 4,8 s pour certains premiers clics; tâches jusqu’à 3,4 s | coût de démarrage Vite/lazy-loading; ce n’est pas une mesure iPhone physique |
| Mémoire heap, séquence réchauffée | ~128,6 MB; 170 nœuds DOM | point de comparaison, pas seuil de production |

Cette référence doit être reprise après Globe MapLibre puis après refonte UX avec le même viewport et les mêmes parcours : swipes, clic immédiat après swipe, Watch/Explore/Globe/Profile, mémoire et long tasks. Elle ne permet pas de certifier la fluidité sur appareil physique; aucune mesure native iPhone n’a été collectée dans cette session.

## Réserves et prochaine action

1. Refaire un live court lorsque l’enregistrement Cloudflare est correctement présent. Vérifier l’UID vidéo pour le Live Input, la disponibilité, la miniature `thumbnail`, le replay et le recap.
2. Vérifier sur l’enregistrement réel que les statistiques finales concordent entre Firestore et le recap, et qu’un spectateur attribué `ref=warren` produit bien l’événement de vue. Les anciennes diffusions testées avant le correctif ne peuvent pas être rétro-attribuées.
3. Valider séparément les jobs planifiés Pub/Sub dans un environnement Emulator Suite qui prend explicitement en charge leur déclenchement; le harness isolé n’a pas démontré cette invocation.

Firebase reste en émulateur; Resend est désactivé. Aucun push, merge, déploiement, reset ou changement de main n’a été fait.
