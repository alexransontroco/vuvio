import { ACTIVITY_CATEGORIES } from '../../data/activityCategories.js';

function getCatLabel(id) {
  return ACTIVITY_CATEGORIES.find((c) => c.id === id)?.label || id;
}

/**
 * Returns { key, messageKey, params, subKey, subParams }
 * key      = stable React key for AnimatePresence (changes = new animation)
 * messageKey = i18n key for the main message
 * params  = i18n interpolation params
 * subKey  = optional i18n key for subtitle
 */
export function getCompanionState(draft) {
  const { step, displayName, selectedCategories, activities, selectedEquipment } = draft;
  const firstName = (displayName || '').trim().split(/\s+/)[0] || '';

  switch (step) {
    case 0: {
      if (firstName.length >= 2) {
        return { key: `meet-${firstName}`, messageKey: 'onboarding.companion.meetName', params: { firstName } };
      }
      return { key: 'welcome', messageKey: 'onboarding.companion.welcome', subKey: 'onboarding.companion.welcomeSub' };
    }
    case 1: {
      const count = selectedCategories.length;
      if (count === 0) return { key: 'int-0', messageKey: 'onboarding.interests.companionMsg' };
      if (count === 1) {
        return { key: `int-${selectedCategories[0]}`, messageKey: 'onboarding.companion.interests1', params: { cat: getCatLabel(selectedCategories[0]) } };
      }
      return { key: `int-2`, messageKey: 'onboarding.companion.interests2', params: { cat1: getCatLabel(selectedCategories[0]), cat2: getCatLabel(selectedCategories[1]) } };
    }
    case 2: {
      const count = activities.length;
      if (count === 0) return { key: 'act-0', messageKey: 'onboarding.activities.companionMsg' };
      if (count === 1) {
        return { key: `act-first`, messageKey: 'onboarding.companion.activities1', params: { act: activities[0] } };
      }
      if (count <= 3) {
        return { key: `act-few`, messageKey: 'onboarding.companion.activities2', params: { act1: activities[0], act2: activities[1] } };
      }
      return { key: 'act-many', messageKey: 'onboarding.companion.activitiesMany' };
    }
    case 3: {
      const count = selectedEquipment.length;
      if (count === 0) return { key: 'gear-0', messageKey: 'onboarding.equipment.companionMsg' };
      if (count === 1) return { key: 'gear-1', messageKey: 'onboarding.companion.gear1' };
      return { key: 'gear-many', messageKey: 'onboarding.companion.gearMany' };
    }
    case 4: {
      return { key: 'bio', messageKey: 'onboarding.bio.companionMsg' };
    }
    case 5: {
      return { key: 'recap', messageKey: 'onboarding.recap.companionMsg', subKey: 'onboarding.companion.recapSub' };
    }
    default:
      return null;
  }
}
