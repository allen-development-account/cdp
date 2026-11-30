import { CustomerProfile } from '../types/cdp';
import { getDeterministicAvatarForPerson, isAnonymousProfileName, normalizePersonName } from './avatarDirectory';

export function isAnonymousEmailAddress(email?: string): boolean {
  const e = String(email || '').trim().toLowerCase();
  if (!e) return true;
  return (
    e.includes('anonymous@') ||
    e.includes('@unregistered.guest') ||
    e.includes('visitor.stream') ||
    e.startsWith('anon_')
  );
}

/**
 * Formats crisp 1-2 character initials stripping parentheses and punctuation
 * (e.g. "Visitor (ljwd)" -> "VL", "Elena Rostova" -> "ER").
 */
export function formatProfileInitials(name?: string): string {
  const words = String(name || 'User')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'U';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

/**
 * Deduplicates profiles that belong to the same person (matching registered primaryEmail
 * or identical non-anonymous normalized unifiedName), merging identities, links, events,
 * and ensuring canonical gender-accurate, name-consistent avatars.
 */
export function deduplicateProfiles(profiles: CustomerProfile[]): CustomerProfile[] {
  const canonicalMap = new Map<string, CustomerProfile>();
  const orderedKeys: string[] = [];

  for (const profile of profiles) {
    const emailKey = !isAnonymousEmailAddress(profile.primaryEmail)
      ? `email:${profile.primaryEmail.trim().toLowerCase()}`
      : null;
    const nameKey = !isAnonymousProfileName(profile.unifiedName)
      ? `name:${normalizePersonName(profile.unifiedName)}`
      : null;

    // Look up whether we already have an entry matching either emailKey or nameKey
    let existingKey: string | undefined;
    if (emailKey && canonicalMap.has(emailKey)) {
      existingKey = emailKey;
    } else if (nameKey) {
      for (const [k, existingProf] of canonicalMap.entries()) {
        if (
          !isAnonymousProfileName(existingProf.unifiedName) &&
          `name:${normalizePersonName(existingProf.unifiedName)}` === nameKey
        ) {
          existingKey = k;
          break;
        }
      }
    }

    const canonicalAvatar = isAnonymousProfileName(profile.unifiedName)
      ? undefined
      : getDeterministicAvatarForPerson(profile.unifiedName);

    if (!existingKey) {
      const key = emailKey || nameKey || `id:${profile.id}`;
      orderedKeys.push(key);
      canonicalMap.set(key, {
        ...profile,
        avatarUrl: canonicalAvatar ?? profile.avatarUrl
      });
      continue;
    }

    const current = canonicalMap.get(existingKey)!;

    // Merge identities cleanly (deduped by type + lowercase value)
    const mergedIdentities = [...current.identities];
    for (const node of profile.identities || []) {
      const exists = mergedIdentities.some(
        (i) => i.type === node.type && i.value.toLowerCase() === node.value.toLowerCase()
      );
      if (!exists) {
        mergedIdentities.push(node);
      }
    }

    // Merge identity links cleanly
    const mergedLinks = [...(current.identityLinks || [])];
    for (const link of profile.identityLinks || []) {
      const exists = mergedLinks.some(
        (l) => l.sourceId === link.sourceId && l.targetId === link.targetId
      );
      if (!exists) {
        mergedLinks.push(link);
      }
    }

    // Merge events cleanly (deduped by id, newest first)
    const eventMap = new Map<string, CustomerProfile['events'][number]>();
    for (const ev of [...(current.events || []), ...(profile.events || [])]) {
      if (!eventMap.has(ev.id)) {
        eventMap.set(ev.id, ev);
      }
    }
    const mergedEvents = Array.from(eventMap.values())
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
      .slice(0, 100);

    // Prefer non-anonymous primaryEmail and richer unified record
    const resolvedEmail = !isAnonymousEmailAddress(current.primaryEmail)
      ? current.primaryEmail
      : profile.primaryEmail;
    const resolvedName = !isAnonymousProfileName(current.unifiedName)
      ? current.unifiedName
      : profile.unifiedName;
    const resolvedAvatar = isAnonymousProfileName(resolvedName)
      ? undefined
      : getDeterministicAvatarForPerson(resolvedName);

    const latestActive =
      Date.parse(profile.lastActiveAt) > Date.parse(current.lastActiveAt)
        ? profile.lastActiveAt
        : current.lastActiveAt;

    canonicalMap.set(existingKey, {
      ...current,
      unifiedName: resolvedName,
      primaryEmail: resolvedEmail,
      primaryPhone: current.primaryPhone || profile.primaryPhone,
      avatarUrl: resolvedAvatar,
      lastActiveAt: latestActive,
      identities: mergedIdentities,
      identityLinks: mergedLinks,
      events: mergedEvents,
      qualifyingAudienceIds: Array.from(
        new Set([...(current.qualifyingAudienceIds || []), ...(profile.qualifyingAudienceIds || [])])
      ),
      activeJourneys: Array.from(
        new Set([...(current.activeJourneys || []), ...(profile.activeJourneys || [])])
      ),
      attributes: {
        ...profile.attributes,
        ...current.attributes,
        totalSpend: Math.max(current.attributes?.totalSpend || 0, profile.attributes?.totalSpend || 0),
        purchaseCount: Math.max(current.attributes?.purchaseCount || 0, profile.attributes?.purchaseCount || 0)
      }
    });
  }

  return orderedKeys.map((k) => canonicalMap.get(k)!);
}
