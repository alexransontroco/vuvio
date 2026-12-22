// Practical steps backed by interfaces in this worktree. Conditional features are
// described as such; scheduled-event social posters are intentionally omitted.
export const CHAPTERS = {
  fr: [
    {
      id: 'compte', title: 'Créer votre compte',
      body: 'Ouvrez votre invitation, puis inscrivez-vous ou connectez-vous avec **exactement l’adresse email indiquée**. Complétez ensuite votre profil Vuvio.',
      steps: ['Ouvrez le lien personnel reçu de Vuvio.', 'Choisissez « Créer un compte » ou « Se connecter ».', 'Utilisez l’adresse indiquée dans l’invitation.', 'Renseignez votre nom et terminez les étapes du profil.'],
      screenshot: ['invitation', 'signup', 'onboarding'],
    },
    {
      id: 'install', title: 'Accéder à Vuvio sur smartphone',
      body: 'Ouvrez **vuvio.app** dans Safari ou Chrome. Vous pouvez ajouter un raccourci vers le site à votre écran d’accueil depuis le menu du navigateur, si cette option est proposée. Le site reste accessible dans le navigateur.',
      steps: ['Sur iPhone : Safari → Partager → « Sur l’écran d’accueil ».', 'Sur Android : Chrome → menu ⋮ → « Ajouter à l’écran d’accueil », si disponible.'],
      tip: 'Avant votre premier Live, vérifiez la batterie, le réseau et les autorisations caméra et micro.',
      screenshot: 'mobileApp',
    },
    {
      id: 'programmer', title: 'Programmer un Live',
      body: 'Depuis votre profil, choisissez « Programmer un live ». Le formulaire crée un événement public avec une date et une page que les spectateurs peuvent consulter.',
      steps: ['Saisissez un titre et une date à plus de cinq minutes.', 'Choisissez la catégorie, l’environnement et la visibilité publique.', 'Ajoutez, si besoin, une description, une ville et une durée estimée.', 'Enregistrez puis vérifiez l’événement depuis votre profil.'],
      tip: 'La couverture se renseigne actuellement par URL ; l’import direct depuis le téléphone n’est pas encore présent dans ce formulaire.',
      screenshot: ['schedule', 'config'],
    },
    {
      id: 'partager', title: 'Configurer et partager l’événement',
      body: 'La page événement affiche le titre, la date, la durée et les inscriptions. Le bouton « Partager » utilise le menu de partage du téléphone ou copie le lien quand ce menu n’est pas disponible. Pour un pilote connecté, le lien inclut sa référence personnelle.',
      steps: ['Ouvrez la page de votre événement.', 'Vérifiez les informations visibles par les spectateurs.', 'Appuyez sur « Partager » et transmettez le lien à votre communauté.'],
      tip: 'Les affiches Facebook, Instagram et Stories de l’événement sont encore en cours d’intégration ; préparez pour l’instant vos publications à partir du lien.',
      screenshot: 'event',
    },
    {
      id: 'lancer', title: 'Lancer le Live',
      body: 'Depuis le bouton « + », choisissez « Lancer un live ». Vous pouvez aussi retrouver un événement programmé dans ce menu et sélectionner « Démarrer maintenant ».',
      steps: ['Préparez votre titre, votre caméra et votre micro.', 'Autorisez l’accès demandé par le navigateur.', 'Vérifiez le cadrage avant de commencer la diffusion.'],
      screenshot: 'start',
    },
    {
      id: 'studio', title: 'Utiliser le Studio sur ordinateur',
      body: 'Pendant un Live actif sur le téléphone, ouvrez **vuvio.app/studio** sur l’ordinateur et connectez-vous avec le même compte. Le Studio recherche votre Live actif et affiche les questions et le chat.',
      steps: ['Démarrez le Live sur le téléphone.', 'Connectez-vous au Studio avec le même compte.', 'Suivez les questions et le chat ; coupez le son du retour vidéo pour éviter l’écho.'],
      tip: 'Sans Live actif, le Studio affiche un état d’attente, comme sur la capture.',
      screenshot: 'studio',
    },
    {
      id: 'pause', title: 'Mettre en pause et reprendre',
      body: 'Pendant la diffusion, le bouton Pause ouvre un choix de durée : 2, 5 ou 10 minutes, ou une pause indéterminée limitée à 30 minutes. Les spectateurs voient un écran d’attente.',
      steps: ['Appuyez sur Pause et choisissez une durée.', 'Appuyez sur Reprendre pour relancer la diffusion.'],
      tip: 'Cette étape nécessite un Live actif ; elle n’est pas simulée dans les captures du guide.',
    },
    {
      id: 'recap', title: 'Consulter le bilan et récupérer le replay',
      body: 'Après le Live, la page **Live Recap** présente les statistiques et les messages. Si un replay est disponible, un bouton permet de demander son téléchargement MP4. Des moments suggérés peuvent apparaître lorsque le replay et des messages sont disponibles.',
      steps: ['Terminez le Live et ouvrez son récapitulatif.', 'Consultez les chiffres et les éventuels moments suggérés.', 'Téléchargez le replay seulement si le bouton « Download MP4 » est affiché.'],
      warning: 'Vérifiez que le téléchargement est terminé avant de fermer définitivement le récapitulatif.',
      screenshot: 'recap',
    },
    {
      id: 'aide', title: 'Retour d’expérience et assistance',
      body: 'Après votre premier Live pilote, remplissez le questionnaire de retour depuis le lien communiqué par Vuvio. Pour toute question, contactez **hello@vuvio.app**.',
      screenshot: 'feedback',
    },
  ],
  en: [
    {
      id: 'account', title: 'Create your account',
      body: 'Open your invitation, then sign up or sign in with **exactly the email address shown**. Complete your Vuvio profile afterwards.',
      steps: ['Open your personal Vuvio invitation link.', 'Choose “Create account” or “Sign in”.', 'Use the address shown in the invitation.', 'Enter your name and finish your profile steps.'],
      screenshot: ['invitation', 'signup', 'onboarding'],
    },
    {
      id: 'install', title: 'Open Vuvio on your phone',
      body: 'Open **vuvio.app** in Safari or Chrome. You can add a shortcut to your home screen from the browser menu if the option is available. The website remains accessible in your browser.',
      steps: ['On iPhone: Safari → Share → “Add to Home Screen”.', 'On Android: Chrome → ⋮ → “Add to Home screen”, if available.'],
      tip: 'Before your first live, check your battery, network, and camera and microphone permissions.',
      screenshot: 'mobileApp',
    },
    {
      id: 'schedule', title: 'Schedule a live',
      body: 'From your profile, choose “Schedule a live”. The form creates a public event with a date and a page viewers can open.',
      steps: ['Enter a title and a date at least five minutes ahead.', 'Choose a category, environment and public visibility.', 'Optionally add a description, city and estimated duration.', 'Save, then check the event from your profile.'],
      tip: 'The cover currently takes an image URL; direct upload from the phone is not yet available in this form.',
      screenshot: ['schedule', 'config'],
    },
    {
      id: 'share', title: 'Check and share your event',
      body: 'The event page shows the title, date, duration and registration form. “Share” opens your phone’s sharing menu or copies the link when that menu is unavailable. For a signed-in pilot, the link includes their personal reference.',
      steps: ['Open your event page.', 'Check the information shown to viewers.', 'Tap “Share” and send the link to your community.'],
      tip: 'Facebook, Instagram and Story event posters are still being integrated; use the event link in your posts for now.',
      screenshot: 'event',
    },
    {
      id: 'go-live', title: 'Start your live',
      body: 'From the “+” button, choose “Start a live”. A scheduled event also appears in this menu with a “Start now” action.',
      steps: ['Prepare your title, camera and microphone.', 'Allow the browser to access your camera and microphone.', 'Check the framing before going live.'],
      screenshot: 'start',
    },
    {
      id: 'studio', title: 'Use Studio on a computer',
      body: 'While your phone is streaming, open **vuvio.app/studio** on your computer and sign in with the same account. Studio finds your active live and shows questions and chat.',
      steps: ['Start the live on your phone.', 'Sign in to Studio with the same account.', 'Follow questions and chat; mute video playback to avoid echo.'],
      tip: 'Without an active live, Studio shows the waiting state pictured below.',
      screenshot: 'studio',
    },
    {
      id: 'pause', title: 'Pause and resume',
      body: 'During a live, Pause offers 2, 5 or 10 minutes, or an open-ended pause limited to 30 minutes. Viewers see a waiting screen.',
      steps: ['Tap Pause and choose a duration.', 'Tap Resume to continue streaming.'],
      tip: 'This step needs an active live; the guide does not simulate it in a screenshot.',
    },
    {
      id: 'recap', title: 'Review the recap and save the replay',
      body: 'After a live, **Live Recap** shows statistics and messages. If a replay is available, a button lets you request an MP4 download. Suggested moments may appear when both a replay and messages are available.',
      steps: ['End the live and open its recap.', 'Review stats and any suggested moments.', 'Download the replay only if “Download MP4” is shown.'],
      warning: 'Make sure the download finishes before closing the recap for good.',
      screenshot: 'recap',
    },
    {
      id: 'support', title: 'Feedback and support',
      body: 'After your first pilot live, complete the feedback form from the link Vuvio provides. For help, contact **hello@vuvio.app**.',
      screenshot: 'feedback',
    },
  ],
};
