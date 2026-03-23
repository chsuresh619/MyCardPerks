import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
} from 'react-native';
import Modal from 'react-native-modal';
import { WalletCard } from '../types';
import { cleanCardName, isTrue, capitalize, formatFeeDisplay } from '../utils/csv';
import {
  SURFACE_COLOR, SURFACE2_COLOR, BORDER_COLOR, ACCENT_COLOR, TEXT_MUTED, TEXT_DIM,
} from '../utils/constants';

interface Props {
  card: WalletCard | null;
  onClose: () => void;
}

export default function BenefitsPanel({ card, onClose }: Props) {
  if (!card) return null;
  const d = card.data;

  // Rewards
  const rewardRows: { cat: string; rate: number; type: string }[] = [];
  for (let n = 1; n <= 10; n++) {
    const cat = d[`reward_category_${n}`];
    const rate = d[`reward_rate_${n}`];
    const type = d[`reward_type_${n}`] || '';
    if (cat && rate) {
      rewardRows.push({ cat, rate: parseFloat(rate), type });
    }
  }
  const seen = new Set<string>();
  const uniqueRewards = rewardRows
    .filter(r => {
      const k = r.cat + r.rate;
      if (seen.has(k)) return false;
      seen.add(k); return true;
    })
    .sort((a, b) => b.rate - a.rate);

  // Perks
  const perks: [string, string][] = [];
  if (isTrue(d.has_lounge_access))              perks.push(['✈️', 'Lounge Access']);
  if (isTrue(d.no_foreign_transaction_fee))     perks.push(['🌍', 'No Foreign Transaction Fee']);
  if (isTrue(d.tsa_precheck_global_entry_credit)) perks.push(['🛂', 'TSA PreCheck / Global Entry Credit']);
  if (isTrue(d.trip_cancellation_insurance))   perks.push(['🛡️', 'Trip Cancellation Insurance']);
  if (isTrue(d.trip_delay_insurance))          perks.push(['⏱️', 'Trip Delay Insurance']);
  if (isTrue(d.baggage_insurance))             perks.push(['🧳', 'Baggage Insurance']);
  if (isTrue(d.rental_car_insurance))          perks.push(['🚗', 'Rental Car Insurance']);
  if (isTrue(d.purchase_protection))           perks.push(['🔒', 'Purchase Protection']);
  if (isTrue(d.extended_warranty))             perks.push(['📋', 'Extended Warranty']);
  if (isTrue(d.cell_phone_protection))         perks.push(['📱', 'Cell Phone Protection']);
  if (isTrue(d.concierge_service))             perks.push(['🎩', 'Concierge Service']);

  // Long-text credits
  const credits: [string, string, string][] = [];
  if (d.travel_credits?.length > 4)    credits.push(['💳', 'Travel Credits',    d.travel_credits]);
  if (d.dining_credits?.length > 4)    credits.push(['🍽️', 'Dining Credits',    d.dining_credits]);
  if (d.streaming_credits?.length > 4) credits.push(['📺', 'Streaming Credits', d.streaming_credits]);
  if (d.hotel_status?.length > 4)      credits.push(['🏨', 'Hotel Status',      d.hotel_status]);

  const feeDisplay = formatFeeDisplay(d.annual_fee);

  return (
    <Modal
      isVisible={!!card}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      style={styles.modal}
      backdropOpacity={0.8}
    >
      <View style={styles.panel}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>{cleanCardName(d.card_name)}</Text>
            <Text style={styles.headerSub}>{d.bank_name}</Text>
          </View>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
          {/* Annual Fee */}
          <Section title="Annual Fee">
            <View style={styles.feeRow}>
              <View style={styles.feePill}>
                <Text style={styles.feePillText}>{feeDisplay}</Text>
              </View>
              {d.annual_fee_notes ? (
                <Text style={styles.feeNote}>{d.annual_fee_notes}</Text>
              ) : null}
            </View>
          </Section>

          {/* Welcome Bonus */}
          {d.welcome_bonus ? (
            <Section title="Welcome Bonus">
              <View style={styles.welcomeBox}>
                <Text style={styles.welcomeText}>{d.welcome_bonus}</Text>
              </View>
            </Section>
          ) : null}

          {/* Rewards */}
          {uniqueRewards.length > 0 && (
            <Section title="Rewards">
              {uniqueRewards.map((r, i) => (
                <View key={i} style={styles.rewardRow}>
                  <Text style={styles.rewardCat}>{capitalize(r.cat)}</Text>
                  <Text style={styles.rewardRate}>
                    {r.rate}{r.type === 'cashback' ? '%' : 'x'}
                  </Text>
                  <Text style={styles.rewardType}>{r.type.toUpperCase()}</Text>
                </View>
              ))}
            </Section>
          )}

          {/* Perks */}
          {perks.length > 0 && (
            <Section title="Perks & Protections">
              <View style={styles.perksGrid}>
                {perks.map(([icon, label], i) => (
                  <View key={i} style={styles.perkItem}>
                    <Text style={styles.perkIcon}>{icon}</Text>
                    <Text style={styles.perkLabel}>{label}</Text>
                  </View>
                ))}
              </View>
            </Section>
          )}

          {/* Credits */}
          {credits.length > 0 && (
            <Section title="Credits & Status">
              {credits.map(([icon, label, detail], i) => (
                <View key={i} style={styles.perkLong}>
                  <Text style={styles.perkIcon}>{icon}</Text>
                  <View style={styles.perkLongBody}>
                    <Text style={styles.perkLongLabel}>{label}</Text>
                    <Text style={styles.perkLongDetail}>{detail}</Text>
                  </View>
                </View>
              ))}
            </Section>
          )}

          <View style={{ height: 32 }} />
        </ScrollView>
      </View>
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={sectionStyles.wrap}>
      <Text style={sectionStyles.title}>{title.toUpperCase()}</Text>
      {children}
    </View>
  );
}

const sectionStyles = StyleSheet.create({
  wrap: { marginBottom: 24 },
  title: {
    fontSize: 11,
    color: TEXT_DIM,
    letterSpacing: 1,
    fontWeight: '600',
    marginBottom: 10,
  },
});

const styles = StyleSheet.create({
  modal: { justifyContent: 'flex-end', margin: 0 },
  panel: {
    backgroundColor: SURFACE_COLOR,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 22,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#252530',
  },
  headerText: { flex: 1 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  headerSub: { fontSize: 13, color: TEXT_MUTED, marginTop: 3 },
  closeBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: '#2a2a38',
    alignItems: 'center', justifyContent: 'center',
    marginLeft: 12,
  },
  closeBtnText: { color: '#aaa', fontSize: 14 },
  body: { paddingHorizontal: 24, paddingTop: 20 },

  // Fee
  feeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  feePill: {
    backgroundColor: SURFACE2_COLOR,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  feePillText: { fontSize: 15, fontWeight: '600', color: '#fff' },
  feeNote: { fontSize: 13, color: '#777', flex: 1 },

  // Welcome
  welcomeBox: {
    backgroundColor: SURFACE2_COLOR,
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 3,
    borderLeftColor: ACCENT_COLOR,
  },
  welcomeText: { fontSize: 14, color: '#ccc', lineHeight: 22 },

  // Rewards
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: SURFACE2_COLOR,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 6,
    gap: 12,
  },
  rewardCat: { flex: 1, fontSize: 14, color: '#ccc' },
  rewardRate: { fontSize: 16, fontWeight: '700', color: '#fff' },
  rewardType: { fontSize: 11, color: TEXT_MUTED, width: 52, textAlign: 'right' },

  // Perks grid
  perksGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  perkItem: {
    width: '48%',
    backgroundColor: SURFACE2_COLOR,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  perkIcon: { fontSize: 18 },
  perkLabel: { fontSize: 13, color: '#ccc', flex: 1, lineHeight: 18 },

  // Credits
  perkLong: {
    backgroundColor: SURFACE2_COLOR,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 8,
  },
  perkLongBody: { flex: 1 },
  perkLongLabel: { fontSize: 14, color: '#ccc', fontWeight: '600' },
  perkLongDetail: { fontSize: 13, color: '#777', marginTop: 4, lineHeight: 18 },
});
