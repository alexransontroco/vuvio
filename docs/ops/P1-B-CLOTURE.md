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

## Addendum de reprise C008 — 23 décembre 2026

La sauvegarde C008 autorisée du 21/12 à 19:42 a été restaurée après préservation de l’état récupérable. Auth, Firestore, Storage, Functions et Pub/Sub tournent de nouveau sous `demo-vuvio-local`; les comptes créateur, spectateur et Warren sont valides et Warren reste Creator Pilot actif, slug `warren`. Une exportation persistante complète a été vérifiée le 23/12 à 20:03 (`recipe-20261223-200340`, Auth + Firestore + Storage, 11 objets Storage). Le démarrage unique est `./scripts/c008-start-local.sh`; les détails et la restauration sont dans `docs/ops/C008-EMULATORS.md`.

Une recette Cloudflare supplémentaire a exercé le chemin complet avec un flux source synthétique : l’application a créé un seul Live Input temporaire, l’ingest RTMPS a produit une vidéo de 38,02 s, `finishStream` a terminé le live et sauvegardé les statistiques, puis `getReplayStatus` a trouvé le document `streams/{id}` public et renvoyé le replay prêt avec sa miniature Cloudflare. La miniature JPEG téléchargée correspondait à la mire de ce propre enregistrement; le replay HLS a été décodé. Le problème réel était que `getReplayStatus` ne lisait que `activeLives`, alors que le chemin de live immédiat conserve le document terminé dans `streams`. Le handler sert maintenant ce chemin avec la même vérification de visibilité publique. L’input et sa vidéo ont été supprimés après vérification; l’inventaire Stream a retrouvé exactement les quatre inputs préexistants. Le flux temporaire, ses événements, ses statistiques et son événement analytique ont été supprimés de C008. Les quatre tests du harness isolé ont réussi lors de la dernière exécution complète; un test a assuré que `ref=warren` est accepté et dédupliqué. Aucun email réel n’a été envoyé.

Le replay Cloudflare et sa miniature réelle sont donc validés via ingest contrôlé, en complément de la recette physique diffusion/End Live déjà confirmée. Réserve : l’invocation périodique gérée par Pub/Sub n’a pas été observée comme déclenchement automatique par l’émulateur; le handler planifié a été invoqué directement dans le harness isolé. Les relances du harness après les 4/4 réussis ont subi un timeout de découverte Functions avant tests; elles n’affectent pas C008. La validation spectateur attribuée Warren a été faite par le parcours analytics du harness, pas par une seconde session physique simultanée pendant le flux synthétique. Le verdict est **GO avec ces réserves documentées** pour clôturer le cycle applicatif P1.b, sans prétendre certifier le transport Pub/Sub périodique ni la recette multi-appareil simultanée.
