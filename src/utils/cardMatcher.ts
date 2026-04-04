import { WalletCard, MerchantGroup, CardSuggestion, SuggestionResult } from '../types';

// ── Keyword map: MerchantType → terms that appear in CSV reward_category fields ──

const KEYWORDS: Record<string, string[]> = {
  dining: [
    'dining', 'restaurant', 'restaurants', 'food', 'cafe', 'cafes',
    'bar', 'bars', 'fast food', 'eating out', 'takeout', 'delivery',
  ],
  grocery: [
    'grocery', 'groceries', 'supermarket', 'supermarkets', 'food store',
    'market', 'whole foods', 'trader joe', 'walmart', 'costco', 'target',
  ],
  gas: [
    'gas', 'fuel', 'gasoline', 'gas station', 'gas stations',
    'petrol', 'ev charging', 'ev', 'electric vehicle',
  ],
  hotel: [
    'hotel', 'hotels', 'lodging', 'motel', 'accommodation', 'resort',
    'inn', 'airbnb', 'vrbo',
  ],
  travel: [
    'travel', 'airline', 'airlines', 'flights', 'airfare', 'airport',
    'car rental', 'car rentals', 'cruises', 'vacation', 'transit',
    'taxis', 'rideshare', 'lyft', 'uber', 'train', 'rail',
  ],
  entertainment: [
    'entertainment', 'movie', 'movies', 'cinema', 'concert', 'concerts',
    'theatre', 'theater', 'stadium', 'sports', 'amusement', 'ticketing',
    'ticketmaster', 'live events',
  ],
  shopping: [
    'shopping', 'department store', 'department stores', 'retail',
    'merchandise', 'amazon', 'online shopping', 'wholesale clubs',
    'clothing', 'electronics',
  ],
  pharmacy: [
    'pharmacy', 'drug', 'drugstore', 'drug store', 'cvs', 'walgreens',
    'rite aid', 'health', 'medical',
  ],
  transit: [
    'transit', 'commuter', 'transportation', 'rideshare', 'lyft', 'uber',
    'subway', 'train', 'bus', 'ferry', 'rail',
  ],
  streaming: [
    'streaming', 'subscription', 'subscriptions', 'digital',
    'netflix', 'hulu', 'spotify', 'disney', 'apple', 'prime',
    'select streaming', 'select subscriptions',
  ],
};

// ── Find the best reward on a single card for a merchant type ─────────────

function getBestRateForType(card: WalletCard, merchantType: string): CardSuggestion | null {
  const d = card.data;
  const keywords = KEYWORDS[merchantType] ?? [merchantType];
  let best: CardSuggestion | null = null;

  for (let n = 1; n <= 10; n++) {
    const cat  = (d[`reward_category_${n}`] ?? '').toLowerCase();
    const rate = parseFloat(d[`reward_rate_${n}`] ?? '0');
    const type = d[`reward_type_${n}`] ?? '';

    if (!cat || !rate) continue;

    const matches = keywords.some(kw => cat.includes(kw));
    if (matches && (!best || rate > best.rewardRate)) {
      best = {
        card,
        rewardRate: rate,
        rewardType: type,
        rewardCategory: d[`reward_category_${n}`],
      };
    }
  }

  return best;
}

// ── Best card across wallet for a single merchant type ────────────────────

export function getBestCardForType(
  walletCards: WalletCard[],
  merchantType: string,
): CardSuggestion | null {
  let best: CardSuggestion | null = null;
  for (const card of walletCards) {
    const s = getBestRateForType(card, merchantType);
    if (s && (!best || s.rewardRate > best.rewardRate)) best = s;
  }
  return best;
}

// ── Compare all wallet cards per merchant group (kept for compatibility) ──

export function getBestCards(
  walletCards: WalletCard[],
  merchantGroups: MerchantGroup[],
): SuggestionResult[] {
  return merchantGroups.map(group => ({
    merchantGroup: group,
    bestCard: getBestCardForType(walletCards, group.type),
  }));
}
