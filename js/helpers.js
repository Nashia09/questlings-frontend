// Small helpers shared by the app and its components.
// Vue templates can't see global functions directly, so components list the ones they use under `methods`.

// The five skill worlds. `key` matches the `world` field stored on each lesson.
const WORLDS = [
  { key: 'inventor', name: 'Inventor Island' },
  { key: 'creator', name: 'Creator Cove' },
  { key: 'rhythm', name: 'Rhythm Reef' },
  { key: 'champion', name: 'Champion Peaks' },
  { key: 'discovery', name: 'Discovery Woods' },
];

// Where classes meet, in the order they sit along one line on the map.
const STOPS = ['Golders Green', 'Brent Cross', 'Hendon', 'Colindale'];

function worldName(key) {
  const world = WORLDS.find((w) => w.key === key);
  return world ? world.name : 'Questlings';
}

function teacherFullName(teacher) {
  return teacher ? `${teacher.firstName} ${teacher.lastName}` : '';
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

// Friendly names for class topics, used on the onboarding interest tiles.
const INTEREST_LABELS = {
  Robotics: 'Building & robots',
  Coding: 'Games & coding',
  Science: 'Science & experiments',
  Art: 'Painting & drawing',
  Pottery: 'Clay & making',
  Music: 'Music & drums',
  Dance: 'Dance & movement',
  Football: 'Football & sport',
  Chess: 'Chess & strategy',
  Maths: 'Numbers & puzzles',
  'Creative Writing': 'Stories & writing',
  'Public Speaking': 'Speaking & confidence',
};

function interestLabel(topic) {
  return INTEREST_LABELS[topic] || topic;
}
