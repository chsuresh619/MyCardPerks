import AsyncStorage from '@react-native-async-storage/async-storage';
import { WalletCard } from '../types';

const KEY = 'wallet_cards_v2';

export async function loadWallet(): Promise<WalletCard[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveWallet(cards: WalletCard[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(cards));
}
