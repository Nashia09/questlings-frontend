// Photos and video clips. All are stock media from Pexels (https://www.pexels.com/license/),
// free to use; we credit every photographer in the footer.
// Lesson photos live on the backend (GET /images/robot.jpg); still frames live in images/stills/;
// the clips stream from Pexels so the project stays small.

// A clip of a real children's class, shown in the hero.
const HERO_VIDEO = {
  src: 'https://videos.pexels.com/video-files/8466947/8466947-hd_1280_720_25fps.mp4',
  poster: 'images/stills/hero.jpg',
  caption: "A children's chess club",
  credit: 'Anastasia Shuraeva',
};

// One short clip per class, keyed by the lesson's image name (robot.jpg → "robot").
const PREVIEW_VIDEOS = {
  robot: { src: 'https://videos.pexels.com/video-files/7868251/7868251-hd_1280_720_25fps.mp4', credit: 'Vanessa Loring' },
  game: { src: 'https://videos.pexels.com/video-files/7868417/7868417-hd_1280_720_25fps.mp4', credit: 'Vanessa Loring' },
  science: { src: 'https://videos.pexels.com/video-files/8471212/8471212-hd_1366_720_25fps.mp4', credit: 'MART PRODUCTION' },
  paint: { src: 'https://videos.pexels.com/video-files/7078982/7078982-hd_1280_720_50fps.mp4', credit: 'Vlada Karpovich' },
  clay: { src: 'https://videos.pexels.com/video-files/8160131/8160131-hd_1280_720_25fps.mp4', credit: 'Pavel Danilyuk' },
  music: { src: 'https://videos.pexels.com/video-files/9647935/9647935-hd_1366_720_25fps.mp4', credit: 'cottonbro studio' },
  dance: { src: 'https://videos.pexels.com/video-files/5893740/5893740-hd_1280_720_30fps.mp4', credit: 'Gustavo Fring' },
  football: { src: 'https://videos.pexels.com/video-files/8937704/8937704-hd_1280_720_25fps.mp4', credit: 'Kampus Production' },
  chess: { src: 'https://videos.pexels.com/video-files/7788806/7788806-hd_1280_720_25fps.mp4', credit: 'Kampus Production' },
  numbers: { src: 'https://videos.pexels.com/video-files/6622684/6622684-hd_1280_720_24fps.mp4', credit: 'Keira Burton' },
  story: { src: 'https://videos.pexels.com/video-files/3981946/3981946-hd_1280_720_30fps.mp4', credit: 'Gustavo Fring' },
  voice: { src: 'https://videos.pexels.com/video-files/8363244/8363244-hd_1280_720_30fps.mp4', credit: 'RDNE Stock project' },
};

function mediaKey(lesson) {
  return lesson.image.replace(/\.[a-z]+$/, '');
}

function previewVideo(lesson) {
  const video = PREVIEW_VIDEOS[mediaKey(lesson)];
  return video ? { ...video, poster: `images/stills/${mediaKey(lesson)}.jpg` } : null;
}

// Everyone whose work appears on the page, for the footer.
const PHOTO_CREDITS = [
  'Vanessa Loring', 'cottonbro studio', 'Дмитрий Зайцев', 'Vlada Karpovich', 'Pavel Danilyuk',
  'DMG Visual Studio', 'nn.TON.nn', 'Anastasia Shuraeva', 'Keira Burton', 'Katerina Holmes',
  'Stephen Tettey Atsu', 'MART PRODUCTION', 'Gustavo Fring', 'Kampus Production', 'RDNE Stock project',
];

// 3D icons: CC0 renders from 3dicons.co, toned to Volt for this project (images/3d/*.webp).
const ICONS = {
  robot: 'rocket', game: 'computer', science: 'lab', paint: 'paint-kit', clay: 'tea-cup', music: 'music',
  dance: 'headphone', football: 'trophy', chess: 'chess', numbers: 'calculator', story: 'pencil', voice: 'mic',
};

const WORLD_ICONS = {
  inventor: 'rocket', creator: 'color-palette', rhythm: 'music', champion: 'trophy', discovery: 'bulb',
};

function icon3d(name) {
  return `images/3d/${name}.webp`;
}

function lessonIcon(lesson) {
  return icon3d(ICONS[mediaKey(lesson)] || 'star');
}

function worldIcon(key) {
  return icon3d(WORLD_ICONS[key] || 'star');
}
