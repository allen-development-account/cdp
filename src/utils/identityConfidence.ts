import { CustomerProfile, IdentityLink, IdentityNode } from '../types/cdp';

export interface NodeConfidenceResult {
  score: number;
  relationship: 'deterministic' | 'probabilistic';
  displayValue: string;
  badgeLabel: string;
  basisSummary: string;
}

const normalizeDigits = (val?: string) => (val || '').replace(/\D+/g, '');

const nodeMatchesEvent = (node: IdentityNode, eventIdentifiers: Record<string, string | undefined>): boolean => {
  const val = node.value.trim().toLowerCase();
  if (!val) return false;

  switch (node.type) {
    case 'email':
      return (eventIdentifiers.email || '').trim().toLowerCase() === val;
    case 'cookie':
      return (eventIdentifiers.cookieId || '').trim().toLowerCase() === val;
    case 'phone': {
      const nodeDigits = normalizeDigits(node.value);
      const evtDigits = normalizeDigits(eventIdentifiers.phone);
      return Boolean(nodeDigits && evtDigits && nodeDigits === evtDigits);
    }
    case 'crmId':
      return (eventIdentifiers.crmId || '').trim().toLowerCase() === val;
    case 'device':
      return (eventIdentifiers.deviceToken || '').trim().toLowerCase() === val;
    default:
      return false;
  }
};

const findDirectLink = (node: IdentityNode, links: IdentityLink[]): IdentityLink | undefined => {
  const normalizedVal = node.value.trim().toLowerCase();
  return links.find((link) => {
    const src = link.sourceId.toLowerCase();
    const tgt = link.targetId.toLowerCase();
    const nid = node.id.toLowerCase();
    if (src === nid || tgt === nid) return true;
    // Handle dynamically stitched IDs such as id_cookie_<val> / id_email_<val>
    return (
      src.endsWith(`_${normalizedVal}`) ||
      tgt.endsWith(`_${normalizedVal}`)
    );
  });
};

export function evaluateNodeConfidence(
  node: IdentityNode,
  profile?: CustomerProfile
): NodeConfidenceResult {
  if (!profile) {
    return {
      score: 0.7,
      relationship: 'probabilistic',
      displayValue: '0.70 (Probabilistic)',
      badgeLabel: '0.70 PROB',
      basisSummary: 'Single-node observation'
    };
  }

  const links = profile.identityLinks || [];
  const events = profile.events || [];
  const directLink = findDirectLink(node, links);

  const matchingEvents = events.filter(
    (evt) =>
      nodeMatchesEvent(node, evt.identifiers || {}) ||
      (evt.channel && evt.channel === node.source)
  );

  const hasAuthOrPurchaseEvent = matchingEvents.some((evt) =>
    ['Purchase', 'CustomerSignIn', 'FormSubmit', 'ProfileDetailsFilled', 'CheckoutStarted'].includes(evt.eventType)
  );

  const hasCoOccurringAnchorEvent = matchingEvents.some((evt) => {
    const ids = evt.identifiers || {};
    const matchesThis = nodeMatchesEvent(node, ids);
    if (!matchesThis) return false;
    const hasEmailOrCrm = Boolean(ids.email || ids.crmId);
    return node.type !== 'email' && hasEmailOrCrm;
  });

  const isGuestProfile =
    !profile.primaryEmail || profile.primaryEmail.endsWith('@unregistered.guest');

  // 1. Explicit IdentityLink edge exists in profile.identityLinks
  if (directLink) {
    const clampedScore = Math.max(0.1, Math.min(1, Number(directLink.confidence.toFixed(2))));
    const isDet = directLink.relationship === 'deterministic' && clampedScore >= 0.99;

    // If probabilistic link has extra live event corroboration, give small bounded boost up to 0.96
    const boostedScore = isDet
      ? 1.0
      : Math.min(0.96, Number((clampedScore + Math.min(0.02, matchingEvents.length * 0.01)).toFixed(2)));

    return {
      score: boostedScore,
      relationship: isDet ? 'deterministic' : 'probabilistic',
      displayValue: isDet ? '1.0 (Deterministic)' : `${boostedScore.toFixed(2)} (Probabilistic)`,
      badgeLabel: isDet ? '1.0 MATCH' : `${boostedScore.toFixed(2)} PROB`,
      basisSummary: `${directLink.linkedByEvent} · ${matchingEvents.length} ${matchingEvents.length === 1 ? 'event' : 'events'}`
    };
  }

  // 2. Primary verified email or CRM ID anchor on a known customer profile
  if ((node.isPrimary || node.value === profile.primaryEmail) && !isGuestProfile && (node.type === 'email' || node.type === 'crmId')) {
    return {
      score: 1.0,
      relationship: 'deterministic',
      displayValue: '1.0 (Deterministic)',
      badgeLabel: '1.0 MATCH',
      basisSummary: `Primary anchor (${node.source}) · ${matchingEvents.length} ${matchingEvents.length === 1 ? 'event' : 'events'}`
    };
  }

  // 3. Co-occurring event with authenticated anchor even if IdentityLink wasn't materialized yet
  if (hasCoOccurringAnchorEvent && hasAuthOrPurchaseEvent) {
    return {
      score: 1.0,
      relationship: 'deterministic',
      displayValue: '1.0 (Deterministic)',
      badgeLabel: '1.0 MATCH',
      basisSummary: `Auth/Order co-occurrence · ${matchingEvents.length} ${matchingEvents.length === 1 ? 'event' : 'events'}`
    };
  }

  // 4. Probabilistic calculation from available node & profile signals
  const namespaceBase: Record<IdentityNode['type'], number> = {
    crmId: 0.84,
    email: 0.82,
    phone: 0.76,
    device: 0.66,
    cookie: 0.56
  };

  let score = namespaceBase[node.type] ?? 0.65;

  // Source channel authority
  if (/salesforce|crm|snowflake/i.test(node.source)) {
    score += 0.06;
  } else if (/pos|terminal|stripe|shopify/i.test(node.source)) {
    score += 0.04;
  } else if (/mobile/i.test(node.source)) {
    score += 0.02;
  }

  // Corroboration from profile.events
  score += Math.min(0.12, matchingEvents.length * 0.05);
  if (hasAuthOrPurchaseEvent) {
    score += 0.06;
  } else if (hasCoOccurringAnchorEvent) {
    score += 0.08;
  }

  // Attribute consistency (e.g. phone matches primaryPhone digits)
  if (
    node.type === 'phone' &&
    profile.primaryPhone &&
    normalizeDigits(node.value) === normalizeDigits(profile.primaryPhone)
  ) {
    score += 0.05;
  }

  // Observation span between firstSeen and lastSeen
  const spanDays = Math.max(
    0,
    (new Date(node.lastSeen).getTime() - new Date(node.firstSeen).getTime()) / (1000 * 60 * 60 * 24)
  );
  if (spanDays >= 7) {
    score += 0.04;
  } else if (spanDays >= 1) {
    score += 0.02;
  }

  const finalScore = Number(Math.max(0.5, Math.min(0.95, score)).toFixed(2));

  return {
    score: finalScore,
    relationship: 'probabilistic',
    displayValue: `${finalScore.toFixed(2)} (Probabilistic)`,
    badgeLabel: `${finalScore.toFixed(2)} PROB`,
    basisSummary: `${node.source} · ${matchingEvents.length} ${matchingEvents.length === 1 ? 'event' : 'events'}${
      links.length === 0 ? ' · unlinked' : ''
    }`
  };
}
