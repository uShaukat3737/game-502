// ArcadeBackground.js
// Full-screen backdrop for every screen: dark navy with a faint neon grid
// (like the card frames in the design) and soft glows at the top and bottom.

import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { colors } from '../theme';

const CELL = 32; // grid square size in px

export default function ArcadeBackground({ children, style }) {
  const { width, height } = useWindowDimensions();
  const cols = Math.ceil(width / CELL);
  const rows = Math.ceil(height / CELL);

  return (
    <View style={[styles.root, style]}>
      {/* pointerEvents none so the grid never blocks taps */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {Array.from({ length: cols }, (_, i) => (
          <View key={`v${i}`} style={[styles.vLine, { left: i * CELL }]} />
        ))}
        {Array.from({ length: rows }, (_, i) => (
          <View key={`h${i}`} style={[styles.hLine, { top: i * CELL }]} />
        ))}
        <View style={[styles.glow, styles.glowTop]} />
        <View style={[styles.glow, styles.glowBottom]} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  vLine: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: colors.primary, opacity: 0.05 },
  hLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: colors.primary, opacity: 0.05 },
  glow: { position: 'absolute', left: 0, right: 0, height: 140 },
  glowTop: { top: 0, backgroundColor: colors.accent, opacity: 0.07 },
  glowBottom: { bottom: 0, backgroundColor: colors.primary, opacity: 0.06 },
});
