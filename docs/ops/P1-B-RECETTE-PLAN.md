# P1.b — Plan de recette Live Lifecycle

Statut : recette physique terminée jusqu’à End Live; clôture P1.b avec réserve replay. Le rapport final est `docs/ops/P1-B-CLOTURE.md`. Les quatre Live Inputs préexistants sont intacts et quatre inputs de recette sans vidéo ont été supprimés. Cloudflare n’a exposé aucun enregistrement des lives testés; le replay et sa miniature réelle restent à valider avec un enregistrement effectif. Les tests Firestore passent dans un harness isolé; les jobs planifiés Pub/Sub ne sont pas prouvés par publication directe dans cet émulateur. Firebase reste C008, sans reset; Resend reste désactivé.

C037 Guest Access (`32ec06db`) est déjà intégré dans le baseline `dev`; P1.b est préparé sur ce baseline après l’autorisation utilisateur de préparation du 22/12. Tout appel Cloudflare réel reste soumis à un GO distinct. Les parcours invité ne doivent pas modifier la route Event publique, `?ref=` ou les protections Admin C008.

## Préparation

1. Réutiliser la configuration C008 et les comptes de recette existants. Ne pas réinitialiser Auth, Firestore ou Storage.
2. Ouvrir l’application sur Mac à `https://localhost:5191`; sur iPhone connecté au même Wi-Fi, utiliser `https://192.168.1.172:5191`. Le certificat mkcert de P0.b couvre `localhost`, `127.0.0.1` et l’adresse LAN actuelle `192.168.1.172`. Il est conservé dans `certs/` (ignoré par Git); le serveur 5191 utilise désormais HTTPS. Vérifier la confiance du certificat iPhone avant la connexion.
3. Vérifier que le projet est `demo-vuvio-local`, que les SDK Firebase et `/api` passent par les émulateurs, et que seuls les flux Cloudflare de recette explicitement autorisés sont activés dans Functions Emulator.
4. Confirmer les comptes créateur, spectateur et Warren (`ref=warren`). Ne pas cliquer sur un démarrage live réel avant l’autorisation Cloudflare.

## État de préparation — 2026-12-22/23

- C008 reste sur `demo-vuvio-local`. Après l’arrêt observé d’Auth, son état a été restauré seul depuis le dernier export vérifié : les trois comptes de recette ont gardé leurs UID, leur connexion fonctionne par HTTPS LAN, et Firestore 8080 n’a pas été redémarré. Functions 5001 a été relancé seul avec le CLI Firebase installé, les hôtes Auth/Firestore/Storage explicites et le garde-fou Cloudflare local. Storage 9199 est actuellement arrêté; le dernier export Storage ne contient qu’une définition de bucket et aucun objet, donc aucune restauration Storage n’a été tentée. Vite 5191 répond en HTTPS.
- Le certificat et sa chaîne mkcert ont été vérifiés en local sur `https://localhost:5191` et `https://192.168.1.172:5191`; les deux origines servent l’application. Login Warren par `identitytoolkit` via LAN et lecture de son profil Firestore ont répondu 200. Les proxys LAN Auth, Firestore et Functions sont actifs; le proxy Storage existe mais le service 9199 est à l’arrêt.
- Le build frontend n’a pas été relancé. L’accès HTTPS et les réponses des émulateurs Auth, Firestore et Functions sont contrôlés actuellement; Storage reste arrêté comme indiqué ci-dessus. L’accès physique depuis l’iPhone et les permissions caméra/micro réelles restent à confirmer. Le test Chrome headless avec médias factices a échoué avant chargement sur un crash Crashpad.
- Le GO utilisateur pour deux lives de recette a été reçu. La valeur mal formée de C008 a été remplacée sans affichage par les clés Cloudflare existantes du checkout principal Vuvio. L’API Stream dédiée confirme que le token est actif et peut lister quatre Live Inputs; les métadonnées générales du compte et du token restent protégées par 403 et ne servent pas à conclure sur les permissions Stream. Les quatre inputs préexistants ont été enregistrés dans un inventaire local sous `/tmp/vuvio-c008-p1b/` et restent inchangés. Le double opt-in `getCloudflareEnv()` est actif uniquement pour le processus local Functions Emulator et correspond à cet ID. Aucun Live Input de recette n’a encore été créé.
- Aucun email externe n’a été envoyé. Les emails d’événement sont déjà supprimés par `emailService` dans l’émulateur; le trigger d’email waitlist a maintenant le même garde-fou. La recette ne doit pas soumettre le formulaire waitlist ni activer un flux externe sans autorisation distincte.
- Le test navigateur d’acquisition vidéo simulée n’a pas pu démarrer : le Chrome headless local a quitté sur une erreur Crashpad avant l’ouverture de page. Cela ne modifie pas les données C008. La validation caméra/micro se fera sur Mac et iPhone dans la recette manuelle.
- Comme le Functions Emulator reste un processus séparé, ses déclencheurs Firestore et Pub/Sub indiquent « emulator does not exist or is not running » et sont ignorés. Les handlers HTTP utilisés pour activation, fin et replay accèdent à Firestore avec l’hôte C008 explicite; ne pas considérer les notifications issues de triggers comme validées.

Commande de reprise du seul Functions Emulator, après avoir vérifié que les ports C008 sont déjà actifs (elle ne démarre ni ne réinitialise Firestore/Auth/Storage) :

```bash
source ~/.nvm/nvm.sh && nvm use
GCLOUD_PROJECT=demo-vuvio-local \
GOOGLE_CLOUD_PROJECT=demo-vuvio-local \
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 \
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 \
STORAGE_EMULATOR_HOST=127.0.0.1:9199 \
node /Users/alexandreranson/.nvm/versions/node/v18.20.8/lib/node_modules/firebase-tools/lib/bin/firebase.js \
  emulators:start --config firebase.c008.json --project demo-vuvio-local --only functions --non-interactive
```

## Parcours

1. **Démarrage immédiat** — après autorisation Cloudflare, depuis le bouton Vuvio, démarrer un live, accorder caméra et microphone, confirmer l’activation Lifecycle et l’arrivée du créateur dans sa session live.
2. **Démarrage programmé** — programmer un événement, le retrouver dans Profil et Upcoming, puis le démarrer avant/à/après l’heure prévue tant qu’il reste activable. Vérifier que tous les points d’entrée réutilisent `useStartScheduledLive`.
3. **Diffusion** — publier depuis le téléphone créateur sur l’ingest WHIP du compte de test autorisé; contrôler l’état du live et les transitions Lifecycle dans Firestore.
4. **Réception spectateur** — rejoindre depuis un second appareil/session; vérifier la lecture HLS en priorité, la qualité de réception et l’absence de dépendance à une URL locale inaccessible.
5. **Attribution Creator Pilots** — ouvrir l’événement de Warren sur l’origine locale avec `?ref=warren`, vérifier clic/visiteur unique, inscription confirmée, conservation pendant onboarding et acquisition. Ouvrir ensuite la diffusion depuis le même parcours spectateur et contrôler que l’événement analytics garde `creatorRef=warren`; comparer les compteurs Admin Creator Pilots Performance et vérifier la déduplication.
6. **Fin du live** — terminer proprement la diffusion; vérifier les notifications et statistiques finales. Conserver `activeLives/{liveId}` jusqu’au nettoyage serveur prévu pour permettre le traitement replay.
7. **Live Recap et replay** — réutiliser le flux Replay MVP existant et ses contrôles de disponibilité; confirmer la création du recap et l’URL replay uniquement après traitement réel de l’ingest de test. Ne pas appeler le relais Cloud Run comme substitut au parcours WebRTC local documenté.

## Cloudflare Stream — garde-fous et nettoyage

- La configuration locale privée contient les clés `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_WEBHOOK_SECRET` et `CLOUDFLARE_CUSTOMER_CODE`; aucune valeur n’est affichée. Le candidat vient du checkout principal Vuvio, où il est utilisé par le backend existant, et son endpoint Stream permet la lecture des inputs. Le plan limite les mutations à deux inputs titrés `C008-P1B-TEST-<runId>` et leur enregistrement, avec suivi des UIDs dans un manifeste local et suppression exacte après validation du replay.
- Ne pas utiliser `CloudflareTestPage.jsx` : elle n’est pas raccordée à une route et son `API_BASE` pointe sur l’API déployée. La route backend `create-test-input` est protégée mais non utilisable avec les secrets masqués. Elle crée une ressource `vuvio-test-*` sans manifeste de nettoyage. Pour P1.b, utiliser le parcours programmé/démarrage existant après GO et identifier chaque ressource par `streamId` exact et un titre local préfixé `C008-P1B-TEST-<runId>`.
- Le client actuel demande `recording.mode: automatic`; il ne fixe pas `deleteRecordingAfterDays` et n’a pas de durée maximale d’émission. `timeoutSeconds: 10` règle le comportement après une coupure, ce n’est pas une limite de durée. Cloudflare facture les minutes stockées et livrées; l’ingress et l’encodage sont gratuits. Une diffusion sans spectateur n’ajoute pas de minutes livrées, mais son enregistrement compte pour le stockage. La documentation actuelle indique 1 USD / 1 000 minutes livrées et une capacité de stockage prépayée par blocs de 1 000 minutes à 5 USD; le coût marginal de stockage dépend donc de la capacité déjà achetée. Références : [pricing Stream](https://developers.cloudflare.com/stream/pricing/) et [recording d’un live](https://developers.cloudflare.com/stream/stream-live/start-stream-live/).
- La suppression automatique des enregistrements est absente du payload actuel. La doc Cloudflare fixe un minimum de 30 jours pour `deleteRecordingAfterDays`; cela ne remplace donc pas la suppression manuelle juste après la recette.
- Pour borner l’usage après GO : un seul run, un live à la fois, 5 minutes d’émission visées, un seul spectateur HLS, pas de simulcast ni de téléchargement MP4; arrêt manuel confirmé immédiatement après chaque cas. Le watchdog planifié n’est pas actif dans le Functions Emulator séparé.
- Nettoyage sûr : conserver un petit manifeste local sans secrets contenant uniquement `runId`, `streamId`, `cloudflareLiveInputId` et les UID d’enregistrement trouvés pour cet input. Après validation du replay, supprimer chaque UID vidéo listé puis supprimer cet input exact. Supprimer un Live Input **ne supprime pas** ses enregistrements; la suppression de vidéo est une opération distincte et permanente ([DELETE Live Input](https://developers.cloudflare.com/api/stream/live-inputs/methods/delete/), [DELETE video](https://developers.cloudflare.com/api/stream/videos/methods/delete/)). Le code possède des méthodes internes `deleteLiveInput` et `deleteVideo`, mais aucune route de nettoyage P1.b limitée à un manifeste de run. Ne pas lancer un nettoyage par préfixe, ni modifier ou supprimer les ressources préexistantes.

## Déclencheurs Firestore et Pub/Sub sans perturber C008

- Le Functions Emulator actuel tourne dans un CLI séparé : il peut appeler Firestore via l’hôte explicite, mais n’est pas enregistré dans le hub Firestore/Pub/Sub C008. Ses triggers Firestore et jobs planifiés sont donc ignorés.
- Recommandation : vérifier les triggers dans un harness Emulator Suite éphémère, lancé par **un seul** CLI avec Firestore, Functions et Pub/Sub sur des ports alternatifs et le projet demo `demo-vuvio-p1b-triggers`. Utiliser des fixtures synthétiques minimales, aucun secret Cloudflare/Resend, et des assertions sur les documents/événements attendus. Cela ne touche ni aux ports ni aux données C008. Ne pas recopier les données C008 dans ce harness, sauf besoin démontré par un test précis.
- Une vérification des triggers sur les données C008 elles-mêmes nécessiterait une sauvegarde vérifiée puis un redémarrage coordonné de tous les émulateurs C008 sous le même CLI; cela interromprait les sessions locales. Cette option n’est ni nécessaire pour préparer P1.b ni engagée.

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
