// GameButton.js
// Reusable arcade-style neon button with a springy press animation (react-native-reanimated).

import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { playSound } from '../services/soundService';
import { boxGlow, colors, fonts, radius, textGlow } from '../theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// For each variant: the neon colour, the fill, and the text colour.
const VARIANTS = {
  primary: { color: colors.primary, fill: colors.primary, text: '#04101F', lip: colors.primaryDark },
  accent: { color: colors.success, fill: colors.success, text: '#04140A', lip: '#16933F' },
  secondary: { color: colors.accent, fill: colors.surface, text: colors.accent, lip: '#2A1B55' },
  danger: { color: colors.danger, fill: colors.danger, text: '#1F0409', lip: '#A3182B' },
  ghost: { color: colors.border, fill: 'transparent', text: colors.text, lip: 'transparent' },
};

export default function GameButton({ title, onPress, variant = 'primary', disabled, style, small, struck, silent }) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const v = VARIANTS[variant];
  const filled = variant !== 'ghost' && variant !== 'secondary';

  return (
    <AnimatedPressable
      disabled={disabled}
      onPress={() => {
        if (!silent) playSound('click');
        if (onPress) onPress();
      }}
      onPressIn={() => {
        scale.value = withTiming(0.97, { duration: 80 });
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: 120 });
      }}
      style={[
        styles.btn,
        small && styles.small,
        { backgroundColor: v.fill, borderColor: v.color, borderBottomColor: v.lip === 'transparent' ? v.color : v.lip },
        !disabled && variant !== 'ghost' && boxGlow(v.color, 6),
        { opacity: disabled ? 0.4 : 1 },
        animStyle,
        style,
      ]}
    >
      <Text
        style={[
          styles.text,
          small && styles.smallText,
          { color: v.text },
          struck && styles.struck,
          !filled && variant === 'secondary' && textGlow(v.color, 6),
        ]}
      >
        {title}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 5, // chunky "lip" gives the arcade-button look
    alignItems: 'center',
    justifyContent: 'center',
  },
  small: { paddingVertical: 8, paddingHorizontal: 10, borderBottomWidth: 4 },
  text: { fontFamily: fonts.pixel, fontSize: 11, letterSpacing: 0.5, textAlign: 'center' },
  smallText: { fontSize: 8 },
  struck: { textDecorationLine: 'line-through' },
});
