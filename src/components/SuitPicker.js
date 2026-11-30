// SuitPicker.js
// Pop-up shown after you play a Jack, so you can name the suit the next player must follow.
// Each suit button uses that suit's neon colour.

import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SUIT_NAME, SUIT_SYMBOL, SUITS } from '../game/deck';
import { boxGlow, colors, fonts, radius, suitColors, textGlow } from '../theme';
import NeonPanel from './NeonPanel';

export default function SuitPicker({ visible, onPick, onCancel }) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        {visible && (
          <Animated.View entering={FadeIn.duration(200)} style={styles.box}>
            <NeonPanel title="WILD JACK" color={colors.accent} style={styles.panel}>
              <Text style={styles.title}>NAME A SUIT</Text>
              <Text style={styles.sub}>The next player must follow it</Text>
              <View style={styles.grid}>
                {SUITS.map((s) => (
                  <Pressable
                    key={s}
                    style={[
                      styles.suitBtn,
                      { backgroundColor: suitColors[s].bg, borderColor: suitColors[s].main },
                      boxGlow(suitColors[s].main, 6),
                    ]}
                    onPress={() => onPick(s)}
                  >
                    <Text style={[styles.symbol, { color: suitColors[s].main }, textGlow(suitColors[s].main, 8)]}>
                      {SUIT_SYMBOL[s]}
                    </Text>
                    <Text style={[styles.suitName, { color: suitColors[s].main }]}>{SUIT_NAME[s].toUpperCase()}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable onPress={onCancel}>
                <Text style={styles.cancel}>CANCEL</Text>
              </Pressable>
            </NeonPanel>
          </Animated.View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(3,5,14,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  box: { width: '100%', maxWidth: 360 },
  panel: { alignItems: 'center' },
  title: { color: colors.text, fontFamily: fonts.pixel, fontSize: 14, ...textGlow(colors.accent, 8) },
  sub: { color: colors.textDim, fontFamily: fonts.body, fontSize: 20, marginTop: 8, marginBottom: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  suitBtn: {
    width: 118,
    margin: 6,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
  },
  symbol: { fontSize: 36 },
  suitName: { fontFamily: fonts.pixel, fontSize: 8, marginTop: 6 },
  cancel: { color: colors.textDim, fontFamily: fonts.pixel, fontSize: 9, marginTop: 14 },
});
