# Admin V2 F4 — progression de reprise

- Branche : `feat/admin-v2-phase-c` ; dernier commit fonctionnel : `4542e33` (finition UX et captures).
- Environnement : Vite 5191 et Chrome DevTools 9222 actifs ; onglet Admin V2 authentifié réutilisable. Le shell sandbox standard échoue avec `system-fcntl` ; les commandes passent par l'élévation contrôlée.
- Réalisé : résultats antérieurs conservés dans le rapport QA ; pagination ordonnée de websiteStats ; Utilisateurs avec six onglets, KPIs, séries d'inscription, ventilations et annuaire filtrable.
- Tests réussis à la reprise : Utilisateurs 63 comptes et 22 UID actifs à la dernière lecture ; six onglets et filtre graphique ; Infrastructure 15 services et contrôles globaux ; Product Center 20 cartes et mobile 390 px ; Documents catégories, filtre et favori ; Finance cohérente entre Business, Financement et Overview ; Roadmap/Expérimentations et persistance locale ; Knowledge Hub, Stratégie, Marché, Décisions, Hypothèses, Audits, Health, Diagnostics ; Connections sept sources et export JSON ; build de production Node 20 réussi (2 939 modules). Vitest reste absent.
- Restant : aucune correction applicative F4 confirmée ; Vitest et les sessions techniques SFU/live restent hors validation. Le rapport QA actuel documente les limites.
- Bugs ouverts : aucun bug applicatif non corrigé confirmé. websiteStats a été refusé par Firestore après le premier correctif ; pagination en ordre implicite restaurée et testée sur 1 203 documents. Vite 5191 a été relancé par launchctl et répond ; cache de récupération conservé.
- Blocage : aucun sur la session Chrome. L'erreur shell sandbox impose une élévation de commande.
- Prochaine action : conserver les preuves locales ; poursuivre uniquement si un nouveau bug est observé ou si une recette SFU/live isolée est explicitement planifiée.
