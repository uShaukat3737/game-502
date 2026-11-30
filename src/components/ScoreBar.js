// ScoreBar.js
// Arcade-style "health bar" showing how close a player is to the 502 limit.
// Fills from green to yellow to red as the total grows. Fill width animates.

import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { TARGET_SCORE } from '../game/engine';
import { colors } from '../theme';

export default function ScoreBar({ total, height = 8, style }) {
  const ratio = Math.min(total / TARGET_SCORE, 1);
  const fill = useSharedValue(ratio);

  useEffect(() => {
    fill.value = withTiming(ratio, { duration: 500 });
  }, [ratio, fill]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));
  const barColor = ratio >= 0.75 ? colors.danger : ratio >= 0.5 ? colors.warning : colors.success;

  return (
    <View style={[styles.track, { height }, style]}>
      <Animated.View style={[styles.fill, { backgroundColor: barColor }, fillStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 4,
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  fill: { height: '100%' },
});
