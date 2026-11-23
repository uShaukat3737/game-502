// GameButton.js
// Reusable button with a springy press animation (react-native-reanimated).

import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { colors, radius } from '../theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function GameButton({ title, onPress, variant = 'primary', disabled, style, small }) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const bg = {
    primary: colors.primary,
    secondary: colors.surfaceLight,
    accent: colors.accent,
    danger: colors.danger,
    ghost: 'transparent',
  }[variant];
  const textColor = variant === 'accent' || variant === 'primary' ? '#14121F' : colors.text;

  return (
    <AnimatedPressable
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.94);
      }}
      onPressOut={() => {
        scale.value = withSpring(1);
      }}
      style={[
        styles.btn,
        small && styles.small,
        { backgroundColor: bg, opacity: disabled ? 0.45 : 1 },
        variant === 'ghost' && styles.ghost,
        animStyle,
        style,
      ]}
    >
      <Text style={[styles.text, small && styles.smallText, { color: textColor }]}>{title}</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  small: { paddingVertical: 8, paddingHorizontal: 14 },
  ghost: { borderWidth: 1.5, borderColor: colors.border },
  text: { fontSize: 16, fontWeight: '800', letterSpacing: 0.3 },
  smallText: { fontSize: 13 },
});
