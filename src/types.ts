export interface CsvCard {
  card_name: string;
  bank_name: string;
  annual_fee: string;
  annual_fee_notes: string;
  welcome_bonus: string;
  reward_category_1: string; reward_rate_1: string; reward_type_1: string;
  reward_category_2: string; reward_rate_2: string; reward_type_2: string;
  reward_category_3: string; reward_rate_3: string; reward_type_3: string;
  reward_category_4: string; reward_rate_4: string; reward_type_4: string;
  reward_category_5: string; reward_rate_5: string; reward_type_5: string;
  reward_category_6: string; reward_rate_6: string; reward_type_6: string;
  reward_category_7: string; reward_rate_7: string; reward_type_7: string;
  reward_category_8: string; reward_rate_8: string; reward_type_8: string;
  reward_category_9: string; reward_rate_9: string; reward_type_9: string;
  reward_category_10: string; reward_rate_10: string; reward_type_10: string;
  has_lounge_access: string;
  lounge_access_details: string;
  no_foreign_transaction_fee: string;
  tsa_precheck_global_entry_credit: string;
  trip_cancellation_insurance: string;
  trip_delay_insurance: string;
  baggage_insurance: string;
  rental_car_insurance: string;
  purchase_protection: string;
  extended_warranty: string;
  cell_phone_protection: string;
  concierge_service: string;
  travel_credits: string;
  dining_credits: string;
  streaming_credits: string;
  hotel_status: string;
  [key: string]: string;
}

export interface WalletCard {
  color: number;
  data: CsvCard;
}

// ── Context-aware suggestion types ──────────────────────────────────────────

export type MerchantType =
  | 'dining'
  | 'grocery'
  | 'gas'
  | 'hotel'
  | 'travel'
  | 'entertainment'
  | 'shopping'
  | 'pharmacy'
  | 'transit'
  | 'streaming';

export interface NearbyMerchant {
  name: string;
  type: MerchantType;
  distance: number; // metres from user
}

export interface MerchantGroup {
  type: MerchantType;
  label: string;
  emoji: string;
  merchants: NearbyMerchant[];
}

export interface CardSuggestion {
  card: WalletCard;
  rewardRate: number;
  rewardType: string;
  rewardCategory: string;
}

export interface SuggestionResult {
  merchantGroup: MerchantGroup;
  bestCard: CardSuggestion | null;
}
