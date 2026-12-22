import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const admin = require('../functions/node_modules/firebase-admin');

const projectId = 'demo-vuvio-local';
const requiredEnv = [
  'C008_CREATOR_PASSWORD',
  'C008_SPECTATOR_PASSWORD',
  'C008_WARREN_PASSWORD',
  'C008_ADMIN_PASSWORD',
];
for (const name of requiredEnv) {
  if (!process.env[name]) throw new Error(`${name} is required`);
}

admin.initializeApp({ projectId });
const auth = admin.auth();
const db = admin.firestore();
const { Timestamp, FieldValue } = admin.firestore;

const accountSpecs = [
  {
    email: 'creator.p1a@example.test',
    password: process.env.C008_CREATOR_PASSWORD,
    displayName: 'Creator P1.a',
    uid: 'WqG22tNchWcX1JdO6sRgBjvJCF2C',
    completeOnboarding: false,
  },
  {
    email: 'spectator.p1a@example.test',
    password: process.env.C008_SPECTATOR_PASSWORD,
    displayName: 'Spectator P1.a',
    completeOnboarding: false,
  },
  {
    email: 'warren.pilot@example.test',
    password: process.env.C008_WARREN_PASSWORD,
    displayName: 'Warren Pilot',
    uid: 'p5eGdn0AD2fUaOzdRDeJwLCHZVbc',
    completeOnboarding: false,
  },
  {
    email: 'alexandre.ranson@gmail.com',
    password: process.env.C008_ADMIN_PASSWORD,
    displayName: 'C008 Local Admin',
    completeOnboarding: true,
  },
];

async function findOrCreateAccount(spec) {
  let user;
  try {
    user = await auth.getUserByEmail(spec.email);
    user = await auth.updateUser(user.uid, {
      password: spec.password,
      displayName: spec.displayName,
      emailVerified: true,
      disabled: false,
    });
  } catch (error) {
    if (error.code !== 'auth/user-not-found') throw error;
    try {
      user = await auth.createUser({
        ...(spec.uid ? { uid: spec.uid } : {}),
        email: spec.email,
        password: spec.password,
        displayName: spec.displayName,
        emailVerified: true,
        disabled: false,
      });
    } catch (createError) {
      if (!spec.uid || createError.code !== 'auth/uid-already-exists') throw createError;
      user = await auth.getUser(spec.uid);
      user = await auth.updateUser(user.uid, {
        email: spec.email,
        password: spec.password,
        displayName: spec.displayName,
        emailVerified: true,
        disabled: false,
      });
    }
  }
  if (spec.email === 'alexandre.ranson@gmail.com') {
    await auth.setCustomUserClaims(user.uid, { admin: true });
  }
  const profileRef = db.collection('users').doc(user.uid);
  const profileSnap = await profileRef.get();
  const identity = {
    uid: user.uid,
    email: spec.email,
    emailNormalized: spec.email.toLowerCase(),
    emailVerified: true,
    displayName: spec.displayName,
    displayNameNormalized: spec.displayName.toLowerCase(),
    updatedAt: FieldValue.serverTimestamp(),
  };
  if (!profileSnap.exists) {
    await profileRef.create({
      ...identity,
      username: null,
      usernameNormalized: null,
      photoURL: null,
      bio: '',
      city: '',
      country: '',
      locationLabel: '',
      primaryActivity: null,
      activities: [],
      preferredCategories: [],
      equipment: [],
      followedCreators: [],
      onboardingCompleted: spec.completeOnboarding,
      authProvider: 'password',
      createdAt: FieldValue.serverTimestamp(),
      lastLoginAt: FieldValue.serverTimestamp(),
    });
  } else {
    const existing = profileSnap.data();
    await profileRef.set({
      uid: user.uid,
      email: spec.email,
      emailNormalized: spec.email.toLowerCase(),
      emailVerified: true,
      ...(existing.displayName ? {} : { displayName: spec.displayName, displayNameNormalized: spec.displayName.toLowerCase() }),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
  }
  return { uid: user.uid, email: spec.email };
}

const accounts = {};
for (const spec of accountSpecs) accounts[spec.email] = await findOrCreateAccount(spec);

const warrenUid = accounts['warren.pilot@example.test'].uid;
const warrenPilotRef = db.collection('pilots').doc(warrenUid);
const warrenPilotSnap = await warrenPilotRef.get();
await warrenPilotRef.set({
  userId: warrenUid,
  email: 'warren.pilot@example.test',
  slug: 'warren',
  active: true,
  status: 'active',
  displayName: 'Warren Pilot',
  ...(warrenPilotSnap.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
  updatedAt: FieldValue.serverTimestamp(),
}, { merge: true });

const now = Date.now();
const eventSpecs = [
  {
    id: 'c008-creator-scheduled-01',
    creatorId: accounts['creator.p1a@example.test'].uid,
    title: 'C008 · Recette couverture et EventPage',
    category: 'Outdoor',
    description: 'Événement local de démonstration pour la recette P1.a.',
    startOffsetHours: 28,
  },
  {
    id: 'c008-creator-scheduled-02',
    creatorId: accounts['creator.p1a@example.test'].uid,
    title: 'C008 · Test inscription spectateur',
    category: 'Adventure',
    description: 'Deuxième événement local pour tester inscription et rappel.',
    startOffsetHours: 52,
  },
  {
    id: 'c008-warren-scheduled-01',
    creatorId: warrenUid,
    title: 'C008 · Sortie test Warren',
    category: 'Cycling',
    description: 'Événement de démonstration du Creator Pilot Warren.',
    startOffsetHours: 76,
  },
];

for (const item of eventSpecs) {
  const ref = db.collection('streams').doc(item.id);
  const existing = await ref.get();
  if (existing.exists) continue;
  const scheduledStartAt = Timestamp.fromMillis(now + item.startOffsetHours * 60 * 60 * 1000);
  await ref.create({
    id: item.id,
    creatorId: item.creatorId,
    title: item.title,
    description: item.description,
    category: item.category,
    subcategories: [],
    environment: 'urban',
    status: 'scheduled',
    visibility: 'public',
    countryCode: 'FR',
    city: 'Paris',
    approximateLocation: null,
    languages: ['fr', 'en'],
    cloudflareLiveInputId: null,
    cloudflareUid: null,
    playbackUrl: null,
    hlsManifestUrl: null,
    scheduledStartAt,
    startedAt: null,
    endedAt: null,
    lastHeartbeatAt: null,
    durationSeconds: 0,
    currentViewerCount: 0,
    peakViewerCount: 0,
    totalUniqueViewers: 0,
    thumbnailUrl: '/assets/icons/icon-512.png',
    estimatedDurationMinutes: 45,
    gearIds: [],
    networkStatus: 'unknown',
    interruptionCount: 0,
    disconnectedSeconds: 0,
    moderationStatus: 'pending',
    recommendationStatus: 'eligible',
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
}

const profiles = await Promise.all(Object.values(accounts).map(async ({ uid, email }) => {
  const snap = await db.collection('users').doc(uid).get();
  return { email, uid, exists: snap.exists, onboardingCompleted: snap.get('onboardingCompleted') === true };
}));
const warrenStatus = await warrenPilotRef.get();
const events = await db.collection('streams').where('id', 'in', eventSpecs.map((item) => item.id)).get();
console.log(JSON.stringify({
  projectId,
  profiles,
  warrenPilot: { userId: warrenStatus.get('userId'), active: warrenStatus.get('active'), slug: warrenStatus.get('slug') },
  demoEvents: events.docs.map((doc) => ({ id: doc.id, creatorId: doc.get('creatorId'), status: doc.get('status') })),
}, null, 2));
