// Small helpers shared by the app and its components.
// Vue templates can't see global functions directly, so components list the ones they use under `methods`.

const WORLD_NAMES = {
  inventor: 'Inventor Island',
  creator: 'Creator Cove',
  rhythm: 'Rhythm Reef',
  champion: 'Champion Peaks',
  discovery: 'Discovery Woods',
};

function worldName(world) {
  return WORLD_NAMES[world] || 'Questlings';
}

// 35 → "£35", 36.5 → "£36.50"
function formatPrice(amount) {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

// plural(1, 'space') → "1 space", plural(3, 'activity', 'activities') → "3 activities"
function plural(count, singular, pluralWord = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralWord}`;
}

function imageUrl(fileName) {
  return `${API_URL}/images/${fileName}`;
}
