export const CUSTOMER_AVATAR_PATHS = [
  '/src/assets/images/avatar_elena_1795851515709.jpg',
  '/src/assets/images/avatar_marcus_1795851515411.jpg',
  '/src/assets/images/avatar_aarav_1795851516160.jpg',
  '/src/assets/images/avatar_sofia_1795851516706.jpg',
  '/src/assets/images/avatar_claire_1795851516483.jpg',
  '/src/assets/images/avatar_kenji_1795851516827.jpg'
];

const SIGNATURE_NAME_AVATAR: Record<string, string> = {
  'elena rostova': '/src/assets/images/avatar_elena_1795851515709.jpg',
  'marcus vance': '/src/assets/images/avatar_marcus_1795851515411.jpg',
  'aarav mehta': '/src/assets/images/avatar_aarav_1795851516160.jpg',
  'sofia tanaka': '/src/assets/images/avatar_sofia_1795851516706.jpg',
  'claire dubois': '/src/assets/images/avatar_claire_1795851516483.jpg',
  'kenji sato': '/src/assets/images/avatar_kenji_1795851516827.jpg'
};

const FEMALE_FIRST_NAMES = new Set([
  'elena', 'sofia', 'sophia', 'claire', 'nadia', 'priya', 'hannah', 'emma', 'olivia', 'ava',
  'mia', 'isabella', 'charlotte', 'amelia', 'harper', 'evelyn', 'abigail', 'emily', 'elizabeth',
  'mila', 'ella', 'avery', 'camila', 'aria', 'scarlett', 'victoria', 'madison', 'luna', 'grace',
  'chloe', 'penelope', 'layla', 'riley', 'zoey', 'zoe', 'nora', 'lily', 'eleanor', 'lillian',
  'addison', 'aubrey', 'ellie', 'stella', 'natalie', 'leah', 'hazel', 'violet', 'aurora',
  'savannah', 'audrey', 'brooklyn', 'bella', 'skylar', 'lucy', 'paisley', 'everly', 'anna',
  'caroline', 'nova', 'genesis', 'emilia', 'kennedy', 'samantha', 'maya', 'willow', 'kinsley',
  'naomi', 'aaliyah', 'sarah', 'ariana', 'allison', 'gabriella', 'alice', 'madelyn', 'cora',
  'ruby', 'eva', 'serenity', 'autumn', 'adeline', 'hailey', 'gianna', 'valentina', 'isla',
  'eliana', 'quinn', 'nevaeh', 'ivy', 'sadie', 'piper', 'lydia', 'alexa', 'josephine', 'julia',
  'delilah', 'arianna', 'vivian', 'kaylee', 'sophie', 'brielle', 'madeline', 'peyton', 'rylee',
  'clara', 'hadley', 'melanie', 'mackenzie', 'reagan', 'adalynn', 'liliana', 'jade', 'katherine',
  'maria', 'lisa', 'jennifer', 'jessica', 'ashley', 'amanda', 'melissa', 'stephanie', 'nicole',
  'rachel', 'laura', 'rebecca', 'michelle', 'sharon', 'karen', 'nancy', 'donna', 'cynthia',
  'angela', 'helen', 'sandra', 'patricia', 'linda', 'barbara', 'susan', 'margaret', 'dorothy',
  'meera', 'ananya', 'divya', 'kavya', 'sneha', 'aisha', 'fatima', 'zara', 'yuki', 'sakura',
  'haruka', 'yuna', 'minji', 'mei', 'lin', 'ingrid', 'astrid', 'freya', 'marie', 'camille'
]);

const MALE_FIRST_NAMES = new Set([
  'marcus', 'aarav', 'kenji', 'aiden', 'lucas', 'mateo', 'liam', 'noah', 'oliver', 'elijah',
  'william', 'james', 'benjamin', 'henry', 'alexander', 'mason', 'michael', 'ethan', 'daniel',
  'jacob', 'logan', 'jackson', 'levi', 'sebastian', 'jack', 'owen', 'theodore', 'samuel',
  'joseph', 'john', 'david', 'wyatt', 'matthew', 'luke', 'asher', 'carter', 'julian', 'grayson',
  'leo', 'jayden', 'gabriel', 'isaac', 'lincoln', 'anthony', 'hudson', 'dylan', 'ezra',
  'thomas', 'charles', 'christopher', 'jaxon', 'maverick', 'josiah', 'isaiah', 'andrew', 'elias',
  'joshua', 'nathan', 'caleb', 'ryan', 'adrian', 'miles', 'eli', 'nolan', 'christian', 'aaron',
  'cameron', 'ezekiel', 'colton', 'luca', 'landon', 'hunter', 'jonathan', 'santiago', 'axel',
  'easton', 'cooper', 'jeremiah', 'angel', 'roman', 'connor', 'jameson', 'robert', 'greyson',
  'jordan', 'ian', 'carson', 'jaxson', 'leonardo', 'nicholas', 'dominic', 'austin', 'everett',
  'brooks', 'xavier', 'kai', 'jose', 'parker', 'adam', 'jace', 'wesley', 'kayden', 'silas',
  'alex', 'eric', 'kevin', 'brian', 'steven', 'mark', 'paul', 'george', 'kenneth', 'edward',
  'carlos', 'diego', 'raj', 'vikram', 'arjun', 'rohan', 'aditya', 'kabir', 'wei', 'hiroshi',
  'takashi', 'taro', 'soren', 'henrik', 'lars', 'felix', 'max', 'victor', 'ivan', 'dmitry'
]);

export function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function normalizePersonName(name?: string): string {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function isAnonymousProfileName(name?: string): boolean {
  const n = normalizePersonName(name);
  if (!n) return true;
  return (
    n.startsWith('visitor') ||
    n.startsWith('anonymous') ||
    n === 'guest' ||
    n === 'guest shopper' ||
    n.startsWith('anon ')
  );
}

export function detectPersonGender(personName?: string): 'female' | 'male' {
  const normalized = normalizePersonName(personName);
  const firstToken = (normalized.split(/[\s._-]+/).find(Boolean) || '').replace(/[^a-z]/g, '');
  if (!firstToken) return 'male';

  if (FEMALE_FIRST_NAMES.has(firstToken)) return 'female';
  if (MALE_FIRST_NAMES.has(firstToken)) return 'male';

  if (
    firstToken.endsWith('ia') ||
    firstToken.endsWith('ina') ||
    firstToken.endsWith('elle') ||
    firstToken.endsWith('ette') ||
    firstToken.endsWith('lyn') ||
    firstToken.endsWith('ah') ||
    (firstToken.endsWith('a') && !['joshua', 'luca', 'ezra', 'mustafa', 'nikita', 'sasha', 'noah'].includes(firstToken))
  ) {
    return 'female';
  }

  return 'male';
}

/**
 * Generates a unique, deterministic, gender-accurate SVG portrait data URI
 * seeded strictly by the normalized person name.
 */
export function createDeterministicSvgPortrait(personName: string, gender: 'female' | 'male'): string {
  const key = normalizePersonName(personName) || 'customer';
  const h = hashSeed(`${gender}:${key}`);

  const bgPalettes = [
    ['#DBEAFE', '#BFDBFE'],
    ['#E0E7FF', '#C7D2FE'],
    ['#E0F2FE', '#BAE6FD'],
    ['#EDE9FE', '#DDD6FE'],
    ['#FCE7F3', '#FBCFE8'],
    ['#ECFDF5', '#D1FAE5'],
    ['#FEF3C7', '#FDE68A'],
    ['#F1F5F9', '#E2E8F0']
  ];
  const skinTones = ['#F7D5BA', '#EAC09D', '#D9A077', '#B87A52', '#8D5534', '#F2C9AC'];
  const hairColors = ['#1E293B', '#3B2314', '#5C3A21', '#78350F', '#111827', '#4A3222'];
  const shirtColors =
    gender === 'female'
      ? ['#1473E6', '#0F766E', '#6D28D9', '#BE185D', '#1D4ED8', '#0369A1']
      : ['#0A3D82', '#1473E6', '#1E293B', '#0F766E', '#334155', '#1D4ED8'];

  const bg = bgPalettes[h % bgPalettes.length];
  const skin = skinTones[(h >>> 3) % skinTones.length];
  const hair = hairColors[(h >>> 6) % hairColors.length];
  const shirt = shirtColors[(h >>> 9) % shirtColors.length];
  const styleVariant = (h >>> 12) % 3;
  const hasGlasses = ((h >>> 15) % 4) === 0;

  let hairBack = '';
  let hairFront = '';

  if (gender === 'female') {
    if (styleVariant === 0) {
      // Shoulder-length layered waves
      hairBack = `<path d="M20 44 C20 20 80 20 80 44 L82 80 C76 84 68 82 65 76 L35 76 C32 82 24 84 18 80 Z" fill="${hair}"/>`;
      hairFront = `<path d="M27 42 C29 24 71 24 73 42 C66 32 54 30 46 34 C38 30 32 34 27 42 Z" fill="${hair}"/>`;
    } else if (styleVariant === 1) {
      // Sleek chin-length bob
      hairBack = `<path d="M22 44 C22 20 78 20 78 44 L77 68 C70 72 64 70 62 66 L38 66 C36 70 30 72 23 68 Z" fill="${hair}"/>`;
      hairFront = `<path d="M26 44 C27 23 73 23 74 44 C64 31 44 29 26 44 Z" fill="${hair}"/>`;
    } else {
      // Soft updo / high bun with side-swept bangs
      hairBack = `<circle cx="50" cy="21" r="12" fill="${hair}"/><path d="M25 44 C25 23 75 23 75 44 Z" fill="${hair}"/>`;
      hairFront = `<path d="M27 42 C31 27 69 27 73 42 C61 32 45 31 27 42 Z" fill="${hair}"/>`;
    }
  } else {
    if (styleVariant === 0) {
      // Clean executive side-part
      hairFront = `<path d="M28 42 C27 23 73 22 72 42 C67 32 58 29 44 31 C36 32 31 35 28 42 Z" fill="${hair}"/>`;
    } else if (styleVariant === 1) {
      // Textured modern crop
      hairFront = `<path d="M28 40 C28 22 72 22 72 40 C65 30 55 27 50 28 C44 27 35 30 28 40 Z" fill="${hair}"/>`;
    } else {
      // Tapered executive cut with slight volume
      hairFront = `<path d="M27 41 C26 20 74 20 73 41 C65 31 53 26 41 29 C34 31 30 35 27 41 Z" fill="${hair}"/>`;
    }
  }

  const glassesSvg = hasGlasses
    ? `<g stroke="#1E293B" stroke-width="1.6" fill="none"><rect x="35" y="44" width="11" height="7" rx="2.5"/><rect x="54" y="44" width="11" height="7" rx="2.5"/><line x1="46" y1="47.5" x2="54" y2="47.5"/></g>`
    : '';

  const neckAndShoulders =
    gender === 'female'
      ? `<path d="M16 100 C18 78 34 73 50 73 C66 73 82 78 84 100 Z" fill="${shirt}"/><path d="M42 73 L50 82 L58 73" fill="#FFFFFF" opacity="0.9"/>`
      : `<path d="M14 100 C16 77 33 72 50 72 C67 72 84 77 86 100 Z" fill="${shirt}"/><path d="M40 73 L50 85 L60 73 Z" fill="#FFFFFF" opacity="0.95"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg[0]}"/><stop offset="100%" stop-color="${bg[1]}"/></linearGradient></defs><rect width="100" height="100" fill="url(#g)"/>${hairBack}${neckAndShoulders}<rect x="43" y="61" width="14" height="14" rx="5" fill="${skin}"/><circle cx="29" cy="49" r="4" fill="${skin}"/><circle cx="71" cy="49" r="4" fill="${skin}"/><ellipse cx="50" cy="47" rx="20" ry="22" fill="${skin}"/>${hairFront}<circle cx="41" cy="47" r="2.2" fill="#1E293B"/><circle cx="59" cy="47" r="2.2" fill="#1E293B"/><path d="M44 57 Q50 61 56 57" stroke="#8C4A3A" stroke-width="1.9" stroke-linecap="round" fill="none"/>${glassesSvg}</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Resolves the canonical avatar URL for a given person name.
 * - Anonymous visitors return undefined (allowing crisp initials avatar).
 * - Signature demo personas return their dedicated portrait photo.
 * - All other distinct person names receive a deterministic, unique, gender-matched SVG portrait.
 */
export function getDeterministicAvatarForPerson(personName?: string): string | undefined {
  if (isAnonymousProfileName(personName)) {
    return undefined;
  }
  const normalized = normalizePersonName(personName);
  if (SIGNATURE_NAME_AVATAR[normalized]) {
    return SIGNATURE_NAME_AVATAR[normalized];
  }
  const gender = detectPersonGender(normalized);
  return createDeterministicSvgPortrait(normalized, gender);
}
