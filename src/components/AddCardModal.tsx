import React, { useState, useMemo } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  FlatList, StyleSheet, Pressable,
} from 'react-native';
import Modal from 'react-native-modal';
import { CsvCard } from '../types';
import { cleanCardName } from '../utils/csv';
import {
  CARD_GRADIENTS, SURFACE_COLOR, SURFACE2_COLOR,
  BORDER_COLOR, ACCENT_COLOR, TEXT_MUTED,
} from '../utils/constants';
import { LinearGradient } from 'expo-linear-gradient';

interface Props {
  visible: boolean;
  allCards: CsvCard[];
  onClose: () => void;
  onAdd: (card: CsvCard, color: number) => void;
}

export default function AddCardModal({ visible, allCards, onClose, onAdd }: Props) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<CsvCard | null>(null);
  const [color, setColor] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);

  const matches = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return allCards.slice(0, 40);
    return allCards
      .filter(c =>
        c.card_name.toLowerCase().includes(q) ||
        c.bank_name.toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [query, allCards]);

  function handleSelect(c: CsvCard) {
    setSelected(c);
    setQuery(`${c.bank_name} — ${cleanCardName(c.card_name)}`);
    setShowDropdown(false);
  }

  function handleAdd() {
    if (!selected) return;
    onAdd(selected, color);
    handleClose();
  }

  function handleClose() {
    setQuery('');
    setSelected(null);
    setColor(0);
    setShowDropdown(false);
    onClose();
  }

  return (
    <Modal
      isVisible={visible}
      onBackdropPress={handleClose}
      onBackButtonPress={handleClose}
      style={styles.modal}
      backdropOpacity={0.75}
      avoidKeyboard
    >
      <View style={styles.sheet}>
        <Text style={styles.title}>Add Card</Text>

        {/* Search */}
        <Text style={styles.label}>SEARCH CARD</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Chase Sapphire, Amex Gold…"
          placeholderTextColor="#555"
          value={query}
          onChangeText={t => {
            setQuery(t);
            setSelected(null);
            setShowDropdown(true);
          }}
          onFocus={() => setShowDropdown(true)}
          autoCorrect={false}
        />

        {/* Dropdown */}
        {showDropdown && matches.length > 0 && (
          <View style={styles.dropdown}>
            <FlatList
              data={matches}
              keyExtractor={(_, i) => String(i)}
              style={{ maxHeight: 200 }}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.dropdownItem}
                  onPress={() => handleSelect(item)}
                >
                  <Text style={styles.dropdownBank}>{item.bank_name}</Text>
                  <Text style={styles.dropdownName}>{cleanCardName(item.card_name)}</Text>
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
            />
          </View>
        )}

        {/* Color picker */}
        <Text style={[styles.label, { marginTop: 20 }]}>CARD COLOR</Text>
        <View style={styles.swatchRow}>
          {CARD_GRADIENTS.map((grad, i) => (
            <TouchableOpacity
              key={i}
              onPress={() => setColor(i)}
              style={[styles.swatchWrap, color === i && styles.swatchSelected]}
            >
              <LinearGradient
                colors={grad}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.swatch}
              />
            </TouchableOpacity>
          ))}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity style={styles.btnSecondary} onPress={handleClose}>
            <Text style={styles.btnSecondaryText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btnPrimary, !selected && styles.btnDisabled]}
            onPress={handleAdd}
            disabled={!selected}
          >
            <Text style={styles.btnPrimaryText}>Add Card</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modal: {
    justifyContent: 'flex-end',
    margin: 0,
  },
  sheet: {
    backgroundColor: SURFACE_COLOR,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 28,
    paddingBottom: 40,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 24,
  },
  label: {
    fontSize: 11,
    color: TEXT_MUTED,
    letterSpacing: 0.8,
    marginBottom: 8,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#0f0f15',
    borderWidth: 1.5,
    borderColor: BORDER_COLOR,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 13,
    color: '#fff',
    fontSize: 16,
  },
  dropdown: {
    backgroundColor: '#1e1e28',
    borderWidth: 1.5,
    borderColor: BORDER_COLOR,
    borderRadius: 12,
    marginTop: 4,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  dropdownBank: {
    fontSize: 11,
    color: TEXT_MUTED,
    marginBottom: 2,
  },
  dropdownName: {
    fontSize: 14,
    color: '#fff',
  },
  separator: {
    height: 1,
    backgroundColor: '#252532',
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  swatchWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  swatchSelected: {
    borderColor: '#fff',
    transform: [{ scale: 1.15 }],
  },
  swatch: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 28,
  },
  btnPrimary: {
    flex: 1,
    backgroundColor: ACCENT_COLOR,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnPrimaryText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  btnSecondary: {
    flex: 1,
    backgroundColor: '#2a2a38',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnSecondaryText: {
    color: '#aaa',
    fontSize: 15,
    fontWeight: '600',
  },
  btnDisabled: {
    opacity: 0.35,
  },
});
