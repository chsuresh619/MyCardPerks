import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { WalletCard as WalletCardType } from '../types';
import { cleanCardName, formatFee } from '../utils/csv';
import { CARD_GRADIENTS } from '../utils/constants';

interface Props {
  card: WalletCardType;
  onPress: () => void;
  onDelete: () => void;
}

export default function WalletCard({ card, onPress, onDelete }: Props) {
  const gradient = CARD_GRADIENTS[card.color] ?? CARD_GRADIENTS[0];
  const feeStr = formatFee(card.data.annual_fee);

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={styles.wrapper}>
      <LinearGradient
        colors={gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <View style={styles.sheen} />

        <TouchableOpacity style={styles.deleteBtn} onPress={onDelete} hitSlop={8}>
          <Text style={styles.deleteBtnText}>✕</Text>
        </TouchableOpacity>

        <View style={styles.cardTop}>
          <View style={styles.cardLeft}>
            <Text style={styles.bankName}>{card.data.bank_name}</Text>
            <Text style={styles.cardName} numberOfLines={2}>
              {cleanCardName(card.data.card_name)}
            </Text>
          </View>
          <View style={styles.chip}>
            {Array.from({ length: 9 }).map((_, i) => (
              <View key={i} style={styles.chipCell} />
            ))}
          </View>
        </View>

        <Text style={styles.hint}>Tap to view benefits</Text>
        <Text style={styles.fee}>{feeStr}</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    aspectRatio: 1.586,
    borderRadius: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  card: {
    flex: 1,
    borderRadius: 18,
    padding: 24,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  sheen: {
    position: 'absolute',
    top: '-60%',
    left: '-20%',
    width: '70%',
    height: '120%',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 999,
  },
  deleteBtn: {
    position: 'absolute',
    top: 12,
    right: 14,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  deleteBtnText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardLeft: { flex: 1, marginRight: 12 },
  bankName: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  cardName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    marginTop: 4,
    lineHeight: 22,
  },
  chip: {
    width: 40,
    height: 30,
    borderRadius: 5,
    backgroundColor: '#d4a843',
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 4,
  },
  chipCell: {
    width: '30%',
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 1,
    margin: 1,
  },
  hint: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.4)',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  fee: { fontSize: 13, color: 'rgba(255,255,255,0.6)' },
});
