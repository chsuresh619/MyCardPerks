import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, TextInput,
} from 'react-native';
import Modal from 'react-native-modal';
import * as Location from 'expo-location';
import { WalletCard, NearbyMerchant } from '../types';
import { fetchNearbyMerchants, MERCHANT_META } from '../utils/merchants';
import { getBestCardForType } from '../utils/cardMatcher';
import { cleanCardName } from '../utils/csv';
import { CARD_GRADIENTS } from '../utils/constants';
import {
  SURFACE_COLOR, SURFACE2_COLOR, ACCENT_COLOR, TEXT_MUTED, TEXT_DIM,
} from '../utils/constants';

interface Props {
  visible: boolean;
  walletCards: WalletCard[];
  onClose: () => void;
}

type Status = 'idle' | 'locating' | 'fetching' | 'done' | 'error';
const CACHE_TTL_MS = 5 * 60 * 1000;

// ── Helpers ───────────────────────────────────────────────────────────────

function fmtDistance(m: number): string {
  return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${m} m`;
}

async function resolveCoords(): Promise<{ latitude: number; longitude: number }> {
  // Fast path: last-known cached position (returns in milliseconds)
  const last = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 });
  if (last) return last.coords;

  // Cold GPS: wait up to 20 s before giving up
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('GPS timed out. Move to an open area and try again.')),
      20_000,
    );
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
      .then(loc => { clearTimeout(timer); resolve(loc.coords); })
      .catch(e  => { clearTimeout(timer); reject(e); });
  });
}

// ── Component ─────────────────────────────────────────────────────────────

export default function SuggestionPanel({ visible, walletCards, onClose }: Props) {
  const [status,    setStatus]    = useState<Status>('idle');
  const [errorMsg,  setErrorMsg]  = useState('');
  const [merchants, setMerchants] = useState<NearbyMerchant[]>([]);
  const [locLabel,  setLocLabel]  = useState('');
  const [query,     setQuery]     = useState('');
  const [selected,  setSelected]  = useState<NearbyMerchant | null>(null);
  const lastFetchRef              = useRef<number>(0);

  // ── Fetch location + merchants ────────────────────────────────────────

  const run = useCallback(async () => {
    setStatus('locating');
    setErrorMsg('');
    setMerchants([]);
    setSelected(null);
    setQuery('');
    setLocLabel('');

    // 1. Permission check
    const { status: perm } = await Location.requestForegroundPermissionsAsync();
    if (perm !== 'granted') {
      setStatus('error');
      setErrorMsg(
        'Location permission denied.\n\nGo to Settings → Apps → My Wallet → Permissions → Location and set it to "While using the app".',
      );
      return;
    }

    // 2. Verify location services are on
    const servicesOn = await Location.hasServicesEnabledAsync();
    if (!servicesOn) {
      setStatus('error');
      setErrorMsg('Location services are turned off. Enable GPS in your device settings and try again.');
      return;
    }

    // 3. Get coordinates (last-known first, then live GPS)
    let coords: { latitude: number; longitude: number };
    try {
      coords = await resolveCoords();
    } catch (e: any) {
      setStatus('error');
      setErrorMsg(e?.message ?? 'Could not determine your location. Please try again.');
      return;
    }

    // 4. Reverse-geocode for display label (non-critical)
    try {
      const [geo] = await Location.reverseGeocodeAsync(coords);
      if (geo) setLocLabel([geo.street, geo.district || geo.city].filter(Boolean).join(', '));
    } catch { /* ignore */ }

    // 5. Fetch nearby merchants
    setStatus('fetching');
    try {
      const list = await fetchNearbyMerchants(coords.latitude, coords.longitude);
      if (list.length === 0) {
        setStatus('error');
        setErrorMsg('No named merchants found within 1 km of your location.\n\nTry in a busier area or increase your range.');
        return;
      }
      setMerchants(list);
      lastFetchRef.current = Date.now();
      setStatus('done');
    } catch (e: any) {
      setStatus('error');
      setErrorMsg(
        `Could not load nearby places.\n\n${e?.message ?? 'Check your internet connection and try again.'}`,
      );
    }
  }, []);

  // Auto-run when panel opens (respects cache TTL)
  const handleShow = useCallback(() => {
    const stale = Date.now() - lastFetchRef.current > CACHE_TTL_MS;
    if (status !== 'locating' && status !== 'fetching' && (status === 'idle' || stale)) {
      run();
    }
  }, [status, run]);

  // ── Filtered merchant list ────────────────────────────────────────────

  const filtered = query.trim()
    ? merchants.filter(m =>
        m.name.toLowerCase().includes(query.toLowerCase()) ||
        MERCHANT_META[m.type].label.toLowerCase().includes(query.toLowerCase()),
      )
    : merchants;

  // ── Card recommendation for selected merchant ─────────────────────────

  const recommendation = selected
    ? getBestCardForType(walletCards, selected.type)
    : null;

  // ── Render ────────────────────────────────────────────────────────────

  return (
    <Modal
      isVisible={visible}
      onModalShow={handleShow}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      style={styles.modal}
      backdropOpacity={0.85}
      avoidKeyboard
    >
      <View style={styles.panel}>

        {/* ── Header ── */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>📍 Nearby Merchants</Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {locLabel || 'Tap a merchant to see which card to use'}
            </Text>
          </View>
          <View style={styles.headerRight}>
            {(status === 'done' || status === 'error') && (
              <TouchableOpacity style={styles.iconBtn} onPress={run}>
                <Text style={styles.iconBtnText}>↻</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.iconBtn} onPress={onClose}>
              <Text style={styles.iconBtnText}>✕</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Loading ── */}
        {(status === 'locating' || status === 'fetching') && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={ACCENT_COLOR} />
            <Text style={styles.loadingText}>
              {status === 'locating' ? 'Getting your location…' : 'Loading nearby merchants…'}
            </Text>
          </View>
        )}

        {/* ── Error ── */}
        {status === 'error' && (
          <View style={styles.center}>
            <Text style={styles.stateEmoji}>⚠️</Text>
            <Text style={styles.errorText}>{errorMsg}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={run}>
              <Text style={styles.retryBtnText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Results ── */}
        {status === 'done' && (
          <>
            {/* Card recommendation (shown when a merchant is selected) */}
            {selected && (
              <View style={styles.recommendationBox}>
                {recommendation ? (
                  <>
                    <Text style={styles.recHeader}>USE THIS CARD AT {selected.name.toUpperCase()}</Text>
                    <View style={styles.recCard}>
                      <View style={[
                        styles.recColorBar,
                        { backgroundColor: CARD_GRADIENTS[recommendation.card.color][1] },
                      ]} />
                      <View style={styles.recCardBody}>
                        <Text style={styles.recCardName} numberOfLines={1}>
                          {cleanCardName(recommendation.card.data.card_name)}
                        </Text>
                        <Text style={styles.recCardBank}>
                          {recommendation.card.data.bank_name}
                        </Text>
                        <Text style={styles.recReason}>
                          Earns {recommendation.rewardRate}
                          {recommendation.rewardType === 'cashback' ? '%' : 'x'} on{' '}
                          {recommendation.rewardCategory}
                        </Text>
                      </View>
                      <View style={[
                        styles.recRatePill,
                        {
                          borderColor: recommendation.rewardType === 'cashback'
                            ? '#4ade80' : '#60a5fa',
                        },
                      ]}>
                        <Text style={[
                          styles.recRateValue,
                          {
                            color: recommendation.rewardType === 'cashback'
                              ? '#4ade80' : '#60a5fa',
                          },
                        ]}>
                          {recommendation.rewardRate}
                          {recommendation.rewardType === 'cashback' ? '%' : 'x'}
                        </Text>
                        <Text style={styles.recRateType}>
                          {recommendation.rewardType?.toUpperCase()}
                        </Text>
                      </View>
                    </View>
                  </>
                ) : walletCards.length === 0 ? (
                  <Text style={styles.noCardText}>
                    Add cards to your wallet to get recommendations.
                  </Text>
                ) : (
                  <Text style={styles.noCardText}>
                    None of your cards earn bonus rewards at {selected.name}.
                  </Text>
                )}
              </View>
            )}

            {/* Search bar */}
            <View style={styles.searchRow}>
              <TextInput
                style={styles.searchInput}
                placeholder="Search merchants…"
                placeholderTextColor={TEXT_DIM}
                value={query}
                onChangeText={setQuery}
                clearButtonMode="while-editing"
              />
            </View>

            <Text style={styles.listHint}>
              {filtered.length} place{filtered.length !== 1 ? 's' : ''} within 1 km · tap to see best card
            </Text>

            {/* Merchant list */}
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {filtered.map((m, i) => {
                const meta       = MERCHANT_META[m.type];
                const isSelected = selected?.name === m.name && selected?.type === m.type;
                return (
                  <TouchableOpacity
                    key={`${m.name}-${m.type}-${i}`}
                    style={[styles.merchantRow, isSelected && styles.merchantRowSelected]}
                    onPress={() => setSelected(isSelected ? null : m)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.merchantEmoji}>{meta.emoji}</Text>
                    <View style={styles.merchantBody}>
                      <Text style={styles.merchantName} numberOfLines={1}>{m.name}</Text>
                      <Text style={styles.merchantType}>{meta.label}</Text>
                    </View>
                    <Text style={styles.merchantDist}>{fmtDistance(m.distance)}</Text>
                    <Text style={[styles.chevron, isSelected && { color: ACCENT_COLOR }]}>
                      {isSelected ? '▲' : '▶'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <View style={{ height: 32 }} />
            </ScrollView>
          </>
        )}
      </View>
    </Modal>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  modal: { justifyContent: 'flex-end', margin: 0 },
  panel: {
    backgroundColor: SURFACE_COLOR,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#252530',
  },
  headerLeft: { flex: 1 },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#fff' },
  headerSub:   { fontSize: 12, color: TEXT_MUTED, marginTop: 3 },
  headerRight: { flexDirection: 'row', gap: 8, marginLeft: 10 },
  iconBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#2a2a38',
    alignItems: 'center', justifyContent: 'center',
  },
  iconBtnText: { color: '#aaa', fontSize: 14 },

  // States
  center: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 20 },
  loadingText: { fontSize: 14, color: TEXT_MUTED, marginTop: 14, textAlign: 'center' },
  stateEmoji: { fontSize: 34, marginBottom: 14 },
  errorText: {
    fontSize: 14, color: '#999', textAlign: 'center',
    lineHeight: 22, marginBottom: 4,
  },
  retryBtn: {
    marginTop: 18, backgroundColor: ACCENT_COLOR,
    paddingHorizontal: 26, paddingVertical: 11, borderRadius: 10,
  },
  retryBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  // Recommendation banner
  recommendationBox: {
    margin: 14,
    marginBottom: 0,
    backgroundColor: '#12121e',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#2a2a48',
  },
  recHeader: {
    fontSize: 10, fontWeight: '800', color: ACCENT_COLOR,
    letterSpacing: 0.8, marginBottom: 10,
  },
  recCard: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  recColorBar: { width: 4, height: 56, borderRadius: 2 },
  recCardBody: { flex: 1 },
  recCardName: { fontSize: 15, fontWeight: '700', color: '#fff' },
  recCardBank: { fontSize: 12, color: TEXT_MUTED, marginTop: 2 },
  recReason:   { fontSize: 11, color: '#6b7db3', marginTop: 3 },
  recRatePill: {
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 6, minWidth: 52,
  },
  recRateValue: { fontSize: 18, fontWeight: '800' },
  recRateType:  { fontSize: 9, color: TEXT_MUTED, marginTop: 1, letterSpacing: 0.5 },
  noCardText: { fontSize: 13, color: TEXT_MUTED, textAlign: 'center', lineHeight: 20 },

  // Search
  searchRow: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 6 },
  searchInput: {
    backgroundColor: '#12121e',
    borderRadius: 10, borderWidth: 1, borderColor: '#2a2a38',
    paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 14, color: '#fff',
  },

  // List hint
  listHint: {
    fontSize: 10, color: TEXT_DIM, letterSpacing: 0.4,
    textTransform: 'uppercase', paddingHorizontal: 16, marginBottom: 8,
  },

  // Merchant rows
  merchantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a26',
    gap: 10,
  },
  merchantRowSelected: {
    backgroundColor: '#151526',
    borderLeftWidth: 3,
    borderLeftColor: ACCENT_COLOR,
  },
  merchantEmoji: { fontSize: 20, width: 28, textAlign: 'center' },
  merchantBody:  { flex: 1 },
  merchantName:  { fontSize: 14, fontWeight: '600', color: '#e0e0f0' },
  merchantType:  { fontSize: 11, color: TEXT_MUTED, marginTop: 2 },
  merchantDist:  { fontSize: 12, color: TEXT_DIM, minWidth: 42, textAlign: 'right' },
  chevron:       { fontSize: 11, color: TEXT_DIM, marginLeft: 4 },
});
