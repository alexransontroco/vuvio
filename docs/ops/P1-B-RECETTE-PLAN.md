# P1.b — Plan de recette Live Lifecycle

Statut : préparé, en attente d’autorisation explicite. Aucun live Cloudflare de test ne doit être créé avant cette autorisation et la confirmation de l’environnement de test permis.

C037 Guest Access (`32ec06db`) est intégré localement dans le baseline `dev` après autorisation. P1.b peut maintenant être préparé sur ce baseline après GO distinct, sans réintégrer C037. Ses parcours invité ne doivent pas modifier la route Event publique, `?ref=` ou les protections Admin C008.

## Préparation

1. Réutiliser la configuration C008 et les comptes de recette existants. Ne pas réinitialiser Auth, Firestore ou Storage.
2. Démarrer les émulateurs avec la sauvegarde C008 vérifiée et le serveur Vite en HTTPS sur Mac et sur le réseau mobile. Vérifier le certificat sur l’iPhone avant de se connecter.
3. Vérifier que le projet est `demo-vuvio-local`, que toutes les requêtes Firebase vont aux émulateurs et qu’aucun secret ou endpoint de production n’est chargé.
4. Confirmer le compte créateur autorisé, le compte spectateur et Warren (`ref=warren`). Utiliser uniquement l’environnement Cloudflare Stream explicitement autorisé pour les essais.

## Parcours

1. **Démarrage immédiat** — depuis le bouton Vuvio, démarrer un live, confirmer l’activation Lifecycle et l’arrivée du créateur dans sa session live.
2. **Démarrage programmé** — programmer un événement, le retrouver dans Profil et Upcoming, puis le démarrer avant/à/après l’heure prévue tant qu’il reste activable. Vérifier que tous les points d’entrée réutilisent `useStartScheduledLive`.
3. **Diffusion** — publier depuis le téléphone créateur sur l’ingest WHIP de test autorisé; contrôler l’état du live et les transitions Lifecycle dans Firestore.
4. **Réception spectateur** — rejoindre depuis un second appareil/session; vérifier la lecture HLS en priorité, la qualité de réception et l’absence de dépendance à une URL locale inaccessible.
5. **Attribution Creator Pilots** — ouvrir un événement Warren avec `?ref=warren`, vérifier clic/visiteur unique, inscription confirmée, conservation pendant onboarding et conversion de spectateur effectivement rejoint. Comparer les compteurs dans Admin Creator Pilots Performance et vérifier la déduplication.
6. **Fin du live** — terminer proprement la diffusion; vérifier les notifications et statistiques finales. Conserver `activeLives/{liveId}` jusqu’au nettoyage serveur prévu pour permettre le traitement replay.
7. **Live Recap et replay** — réutiliser le flux Replay MVP existant et ses contrôles de disponibilité; confirmer la création du recap et l’URL replay uniquement après traitement réel de l’ingest de test. Ne pas appeler le relais Cloud Run comme substitut au parcours WebRTC local documenté.

## Contrôles de clôture

- Répéter les parcours navigateur sur Mac et iPhone en HTTPS; noter version iOS, réseau et origine utilisée.
- Vérifier les règles d’accès créateur/spectateur et les événements backend, sans se fier uniquement à l’affichage UI.
- Vérifier les transitions et timestamps Lifecycle, les statistiques Creator Pilots, les notifications, le recap et le replay.
- Conserver les journaux utiles sans tokens, clés, adresses email réelles ni identifiants Cloudflare sensibles.
- Garder Resend désactivé. La réception d’un email réel nécessite une validation distincte et ne fait pas partie de cette recette locale.

## Références

- `AGENTS.md` — contraintes playback HLS, conservation de `activeLives` et chemin de test relay local.
- `docs/ops/LIFECYCLE-VALIDATIONS.md` — validations P0.a et transitions Lifecycle existantes.
- `CHANGELOG.md` — intégration P0.b de `useStartScheduledLive`.
