// PlayingCard.js
// Draws one card (face up or face down). Uses react-native-reanimated so the
// card springs up when it can be played and squashes slightly when pressed.

import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { isRedSuit, SUIT_SYMBOL } from '../game/deck';
import { colors, radius } from '../theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const CARD_W = 62;
export const CARD_H = 90;

export function CardFace({ card, size = 1 }) {
  const color = isRedSuit(card.suit) ? colors.cardRed : colors.cardBlack;
  const symbol = SUIT_SYMBOL[card.suit];
  return (
    <View style={[styles.card, styles.face, sizeStyle(size)]}>
      <View style={styles.corner}>
        <Text style={[styles.rank, { color, fontSize: 16 * size }]}>{card.rank}</Text>
        <Text style={[styles.cornerSuit, { color, fontSize: 12 * size }]}>{symbol}</Text>
      </View>
      <Text style={[styles.bigSuit, { color, fontSize: 30 * size }]}>{symbol}</Text>
      <View style={[styles.corner, styles.cornerBottom]}>
        <Text style={[styles.rank, { color, fontSize: 16 * size }]}>{card.rank}</Text>
      </View>
    </View>
  );
}

export function CardBack({ size = 1, style }) {
  return (
    <View style={[styles.card, styles.back, sizeStyle(size), style]}>
      <View style={styles.backInner}>
        <Text style={[styles.backText, { fontSize: 14 * size }]}>502</Text>
      </View>
    </View>
  );
}

// A card in the player's hand. `playable` lifts the card, `dim` greys it out,
// `onPress` plays it.
export default function PlayingCard({ card, playable, dim, disabled, onPress }) {
  const lift = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    lift.value = withSpring(playable ? -12 : 0, { damping: 12 });
  }, [playable, lift]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value }, { scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => {
        scale.value = withTiming(0.92, { duration: 80 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1);
      }}
      style={[animStyle, { opacity: dim ? 0.5 : 1 }]}
    >
      <View style={playable ? styles.glow : null}>
        <CardFace card={card} />
      </View>
    </AnimatedPressable>
  );
}

const sizeStyle = (size) => ({ width: CARD_W * size, height: CARD_H * size });

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.sm,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  face: {
    backgroundColor: colors.cardFace,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: { position: 'absolute', top: 4, left: 6, alignItems: 'center' },
  cornerBottom: { top: undefined, left: undefined, bottom: 4, right: 6, transform: [{ rotate: '180deg' }] },
  rank: { fontWeight: '800' },
  cornerSuit: { marginTop: -3 },
  bigSuit: { fontWeight: '600' },
  back: {
    backgroundColor: colors.cardBack1,
    padding: 5,
  },
  backInner: {
    flex: 1,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: colors.cardBack2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { color: '#fff', fontWeight: '900', letterSpacing: 1 },
  glow: {
    borderRadius: radius.sm + 2,
    borderWidth: 2,
    borderColor: colors.accent,
  },
});
