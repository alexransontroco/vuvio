// Mapping category id → i18n key for a bio suggestion chip.
// Resolved via t(`onboarding.bio.suggestions.${key}`).
export const BIO_SUGGESTION_KEYS_BY_CATEGORY = {
  food: 'food',
  crafts: 'crafts',
  outdoor: 'outdoor',
  cycling: 'cycling',
  aviation: 'aviation',
  sailing: 'sailing',
  watersports: 'watersports',
  fishing: 'fishing',
  music: 'music',
  emergency: 'emergency',
  farming: 'farming',
  transport: 'transport',
  energy: 'energy',
};

// Activities → bio key when no matching category exists
const BIO_KEY_BY_ACTIVITY = {
  Cooking: 'food',
  Drawing: 'crafts',
  Work: 'crafts',
  Construction: 'crafts',
  Hiking: 'outdoor',
  Walking: 'outdoor',
  Bicycle: 'cycling',
  'Mountain bike': 'cycling',
  Drone: 'aviation',
  Airplane: 'aviation',
  Paragliding: 'aviation',
  Sailing: 'sailing',
  Surfing: 'watersports',
  Kayaking: 'watersports',
  Fishing: 'fishing',
  Agriculture: 'farming',
  Transport: 'transport',
  Music: 'music',
};

export function suggestionsForCategories(selectedCategories = [], activities = []) {
  // 1. map selected categories
  const fromCategories = selectedCategories
    .map((id) => BIO_SUGGESTION_KEYS_BY_CATEGORY[id])
    .filter(Boolean);

  // 2. add keys derived from activities (avoid duplicates)
  const fromActivities = activities
    .map((a) => BIO_KEY_BY_ACTIVITY[a])
    .filter(Boolean);

  const combined = [...new Set([...fromCategories, ...fromActivities])];

  // 3. Only use generic fallbacks when nothing was matched at all
  if (combined.length === 0) {
    return ['outdoor', 'music', 'crafts'];
  }

  return combined.slice(0, 3);
}
