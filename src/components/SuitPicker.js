// SuitPicker.js
// Pop-up shown after you play a Jack, so you can name the suit the next player must follow.

import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { isRedSuit, SUIT_NAME, SUIT_SYMBOL, SUITS } from '../game/deck';
import { colors, radius } from '../theme';

export default function SuitPicker({ visible, onPick, onCancel }) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        {visible && (
          <Animated.View entering={ZoomIn.springify()} style={styles.box}>
            <Text style={styles.title}>Name a suit</Text>
            <Text style={styles.sub}>The next player must follow it</Text>
            <View style={styles.grid}>
              {SUITS.map((s) => (
                <Pressable key={s} style={styles.suitBtn} onPress={() => onPick(s)}>
                  <Text style={[styles.symbol, { color: isRedSuit(s) ? colors.cardRed : colors.cardBlack }]}>
                    {SUIT_SYMBOL[s]}
                  </Text>
                  <Text style={styles.suitName}>{SUIT_NAME[s]}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable onPress={onCancel}>
              <Text style={styles.cancel}>Cancel</Text>
            </Pressable>
          </Animated.View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5,8,18,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  box: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 22,
    alignItems: 'center',
  },
  title: { color: colors.text, fontSize: 22, fontWeight: '900' },
  sub: { color: colors.textDim, marginTop: 4, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  suitBtn: {
    width: 120,
    margin: 6,
    paddingVertical: 14,
    borderRadius: radius.md,
    backgroundColor: colors.cardFace,
    alignItems: 'center',
  },
  symbol: { fontSize: 36 },
  suitName: { color: colors.cardBlack, fontWeight: '700', marginTop: 2 },
  cancel: { color: colors.textDim, marginTop: 14, fontWeight: '700' },
});
