# Vuvio — Instructions pour Claude

## Ajouter une vidéo live mockup

Quand l'utilisateur dit "ajouter une vidéo mockup" ou "ajouter un live mockup", suivre ce checklist dans l'ordre :

1. **Upload vidéo** sur Firebase Storage
   ```
   gsutil cp "chemin/local/video.mp4" "gs://vuvio-bf328.firebasestorage.app/mock-videos/live-mockups/nom.mp4"
   gsutil acl ch -u AllUsers:R "gs://vuvio-bf328.firebasestorage.app/mock-videos/live-mockups/nom.mp4"
   ```

2. **Générer un thumbnail** avec ffmpeg (à ~2s dans la vidéo)
   ```
   ffmpeg -ss 2 -i "chemin/local/video.mp4" -vframes 1 -q:v 2 /tmp/nom-thumb.jpg
   ```

3. **Upload thumbnail** sur Firebase Storage
   ```
   gsutil cp /tmp/nom-thumb.jpg "gs://vuvio-bf328.firebasestorage.app/mock-videos/live-mockups/nom-thumb.jpg"
   gsutil acl ch -u AllUsers:R "gs://vuvio-bf328.firebasestorage.app/mock-videos/live-mockups/nom-thumb.jpg"
   ```

4. **Ajouter les URLs** dans `src/data/mockVideoUrls.js`
   - URL vidéo dans `MOCK_VIDEO_URLS`
   - URL thumbnail dans `MOCK_THUMBNAILS`

5. **Créer le stream** dans `src/data/mockStreams.js` avec `video: MOCK_VIDEO_URLS.xxx` et `image: MOCK_THUMBNAILS.xxx`

6. **Ajouter l'ID** dans `demoVideoLiveIds` dans `src/routes/WatchPage.jsx`

7. **Ajouter coordonnées** dans `src/data/mapStreams.js` pour que le zoom globe fonctionne

## Déployer

```
vite build && firebase deploy --only hosting:vuvio-bf328
```

Ne déployer QUE depuis `main`. Jamais depuis `dev` ni `experimental`.

## Workflow Git — 3 branches (RÈGLES IMPÉRATIVES)

- **`dev`** → développement quotidien par défaut. Toute nouvelle session démarre ici sauf demande contraire.
- **`main`** → version stable. **AUCUNE fusion dev→main sans autorisation explicite de l'utilisateur.** Ne jamais merger, rebaser, cherry-pick ou pousser sur main sans un "oui" clair.
- **`experimental`** → développement des fonctionnalités expérimentales (worktree Vuvio-Lab).
- **Aucun déploiement production sans autorisation explicite** ("deploy", "ship", "push en prod"). Ne jamais lancer `firebase deploy` de manière autonome.

Détail complet dans [docs/GIT-WORKFLOW.md](docs/GIT-WORKFLOW.md).

Raccourcis :
- Nouvelle feature → `git checkout dev && git checkout -b feat/<slug>`
- Promotion `dev` → `main` : `git checkout main && git merge --ff-only dev` **(uniquement après "oui" explicite)**
- Ne jamais `git push --force` sur `main`
- Ne jamais `git checkout main && git merge dev` de manière autonome — toujours demander

## Fin de session

Après chaque session de travail significative (feature, bug fix, refacto) :

1. Mettre à jour `CHANGELOG.md` avec ce qui a été fait — **sans attendre que l'utilisateur le demande**
2. Mettre à jour les fichiers mémoire dans `.claude/projects/.../memory/`
3. Publier l'avancement dans le registre de coordination (voir ci-dessous)

> Règle : Claude met à jour CHANGELOG.md de manière autonome à la fin de chaque session. Ne pas attendre d'instruction explicite.

## Coordination multi-agent (Claude Code + Codex)

Publier l'avancement dans le registre partagé dans ces situations :
- Fin d'une tâche ou feature
- Après un commit significatif
- Lors d'un blocage
- Après une série de tests
- Avant un handoff
- Après un déploiement

```bash
node scripts/publish-progress.mjs \
  --task "description courte de la tâche" \
  --status completed   # ou active | blocked \
  --next "prochaine action recommandée" \
  --sync               # optionnel : synchronise aussi Firestore
```

Options disponibles : `--agent claude-code|codex|claude-opus`, `--blockers "texte"`, `--worktree /path`.

Registre local : `~/.vuvio-ai/sessions/` + `~/.vuvio-ai/REGISTRY.md` + `~/.vuvio/handoffs.json`
Ces données sont collectées automatiquement par le service AI Ops et visibles dans Admin V2 → AI Operations.
