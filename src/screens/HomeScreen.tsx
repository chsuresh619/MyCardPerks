import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Alert, SafeAreaView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { CsvCard, WalletCard } from '../types';
import { loadWallet, saveWallet } from '../utils/storage';
import { BG_COLOR, TEXT_MUTED } from '../utils/constants';
import creditCards from '../data/creditCards';
import WalletCardComponent from '../components/WalletCard';
import AddCardModal from '../components/AddCardModal';
import BenefitsPanel from '../components/BenefitsPanel';

export default function HomeScreen() {
  const [allCsvCards] = useState<CsvCard[]>(creditCards);
  const [walletCards, setWalletCards] = useState<WalletCard[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [benefitsCard, setBenefitsCard] = useState<WalletCard | null>(null);

  useEffect(() => {
    loadWallet().then(setWalletCards);
  }, []);

  const handleAddCard = useCallback(async (card: CsvCard, color: number) => {
    const updated = [...walletCards, { color, data: card }];
    setWalletCards(updated);
    await saveWallet(updated);
  }, [walletCards]);

  const handleDeleteCard = useCallback((idx: number) => {
    Alert.alert('Remove Card', 'Remove this card from your wallet?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive',
        onPress: async () => {
          const updated = walletCards.filter((_, i) => i !== idx);
          setWalletCards(updated);
          await saveWallet(updated);
        },
      },
    ]);
  }, [walletCards]);

  const cardCountLabel = `${walletCards.length} card${walletCards.length !== 1 ? 's' : ''}`;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Wallet</Text>
          <Text style={styles.headerCount}>{cardCountLabel}</Text>
        </View>

        {walletCards.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>💳</Text>
            <Text style={styles.emptyText}>No cards yet. Add one below.</Text>
          </View>
        ) : (
          <View style={styles.cardStack}>
            {walletCards.map((wc, idx) => (
              <WalletCardComponent
                key={`${wc.data.card_name}-${idx}`}
                card={wc}
                onPress={() => setBenefitsCard(wc)}
                onDelete={() => handleDeleteCard(idx)}
              />
            ))}
          </View>
        )}

        <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddModal(true)}>
          <Text style={styles.addBtnIcon}>＋</Text>
          <Text style={styles.addBtnText}>Add a card</Text>
        </TouchableOpacity>
      </ScrollView>

      <AddCardModal
        visible={showAddModal}
        allCards={allCsvCards}
        onClose={() => setShowAddModal(false)}
        onAdd={handleAddCard}
      />

      <BenefitsPanel
        card={benefitsCard}
        onClose={() => setBenefitsCard(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG_COLOR },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 80,
    paddingTop: 16,
    maxWidth: 480,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  headerTitle: { fontSize: 26, fontWeight: '700', color: '#fff', letterSpacing: -0.5 },
  headerCount: { fontSize: 14, color: TEXT_MUTED },
  cardStack: { gap: 16, marginBottom: 32 },
  empty: { alignItems: 'center', paddingVertical: 48 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { color: '#555', fontSize: 15 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: '#1e1e28',
    borderWidth: 2,
    borderColor: '#333',
    borderStyle: 'dashed',
    borderRadius: 16,
    gap: 10,
  },
  addBtnIcon: { fontSize: 20, color: TEXT_MUTED },
  addBtnText: { fontSize: 15, color: TEXT_MUTED },
});
