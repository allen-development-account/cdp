import avatarElena from '../assets/images/avatar_elena_1795851515709.jpg';
import avatarMarcus from '../assets/images/avatar_marcus_1795851515411.jpg';
import avatarAarav from '../assets/images/avatar_aarav_1795851516160.jpg';
import avatarSofia from '../assets/images/avatar_sofia_1795851516706.jpg';
import avatarClaire from '../assets/images/avatar_claire_1795851516483.jpg';
import avatarKenji from '../assets/images/avatar_kenji_1795851516827.jpg';
import {
  CUSTOMER_AVATAR_PATHS,
  getDeterministicAvatarForPerson,
  isAnonymousProfileName,
  createDeterministicSvgPortrait,
  detectPersonGender
} from './avatarDirectory';

export { CUSTOMER_AVATAR_PATHS };

export const CUSTOMER_AVATAR_POOL = [
  avatarElena,
  avatarMarcus,
  avatarAarav,
  avatarSofia,
  avatarClaire,
  avatarKenji
];

const PATH_TO_ASSET: Record<string, string> = {
  '/src/assets/images/avatar_elena_1795851515709.jpg': avatarElena,
  '/src/assets/images/avatar_marcus_1795851515411.jpg': avatarMarcus,
  '/src/assets/images/avatar_aarav_1795851516160.jpg': avatarAarav,
  '/src/assets/images/avatar_sofia_1795851516706.jpg': avatarSofia,
  '/src/assets/images/avatar_claire_1795851516483.jpg': avatarClaire,
  '/src/assets/images/avatar_kenji_1795851516827.jpg': avatarKenji
};

/**
 * Resolves a profile's avatarUrl to a gender-accurate, person-consistent portrait.
 * - Different person names always receive distinct portraits.
 * - The same person name always resolves to the exact same portrait.
 */
export function resolveAvatarUrl(
  avatarUrl?: string,
  seedId: string = '',
  personName?: string
): string {
  if (personName && !isAnonymousProfileName(personName)) {
    const resolved = getDeterministicAvatarForPerson(personName);
    if (resolved && PATH_TO_ASSET[resolved]) {
      return PATH_TO_ASSET[resolved];
    }
    if (resolved) {
      return resolved;
    }
  }

  if (avatarUrl && PATH_TO_ASSET[avatarUrl]) {
    return PATH_TO_ASSET[avatarUrl];
  }

  if (avatarUrl && !avatarUrl.includes('images.unsplash.com')) {
    return avatarUrl;
  }

  const fallbackSeed = personName || seedId || 'default';
  return createDeterministicSvgPortrait(fallbackSeed, detectPersonGender(fallbackSeed));
}
