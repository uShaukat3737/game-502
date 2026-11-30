// PlayingCard.js
// Draws one card (face up or face down) in the neon retro-arcade style:
// a dark card with a glowing suit-coloured frame, pips laid out like a real
// deck, and a "502" circuit-style back. Uses react-native-reanimated so the
// card springs up when it can be played and squashes slightly when pressed.

import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SUIT_SYMBOL } from '../game/deck';
import { boxGlow, colors, fonts, radius, suitColors, textGlow } from '../theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const CARD_W = 70;
export const CARD_H = 100;

// Where the pips go on number cards. Each pair is [x, y] as a fraction (0 to 1)
// of the middle area of the card.
const LEFT = 0.25;
const RIGHT = 0.75;
const MID = 0.5;
const EIGHT_PIPS = [
  [LEFT, 0.12], [RIGHT, 0.12], [LEFT, 0.37], [RIGHT, 0.37],
  [LEFT, 0.63], [RIGHT, 0.63], [LEFT, 0.88], [RIGHT, 0.88],
];
const PIP_LAYOUT = {
  A: [[MID, MID]],
  2: [[MID, 0.15], [MID, 0.85]],
  3: [[MID, 0.12], [MID, MID], [MID, 0.88]],
  4: [[LEFT, 0.18], [RIGHT, 0.18], [LEFT, 0.82], [RIGHT, 0.82]],
  5: [[LEFT, 0.18], [RIGHT, 0.18], [MID, MID], [LEFT, 0.82], [RIGHT, 0.82]],
  6: [[LEFT, 0.15], [RIGHT, 0.15], [LEFT, MID], [RIGHT, MID], [LEFT, 0.85], [RIGHT, 0.85]],
  7: [[LEFT, 0.15], [RIGHT, 0.15], [MID, 0.33], [LEFT, MID], [RIGHT, MID], [LEFT, 0.85], [RIGHT, 0.85]],
  8: [[LEFT, 0.15], [RIGHT, 0.15], [MID, 0.33], [LEFT, MID], [RIGHT, MID], [MID, 0.67], [LEFT, 0.85], [RIGHT, 0.85]],
  9: [...EIGHT_PIPS, [MID, MID]],
  10: [...EIGHT_PIPS, [MID, 0.25], [MID, 0.75]],
};
const FACE_RANKS = ['J', 'Q', 'K'];

// Pip size depends on how many pips share the card.
const pipSize = (rank) => (rank === 'A' ? 34 : ['2', '3'].includes(rank) ? 20 : ['4', '5', '6'].includes(rank) ? 16 : 13);

export function CardFace({ card, size = 1, highlight }) {
  const suit = suitColors[card.suit];
  const symbol = SUIT_SYMBOL[card.suit];
  const w = CARD_W * size;
  const h = CARD_H * size;

  // The middle area where pips are placed.
  const areaX = 20 * size;
  const areaY = 17 * size;
  const areaW = w - areaX * 2;
  const areaH = h - areaY * 2;

  const isFace = FACE_RANKS.includes(card.rank);
  const fs = pipSize(card.rank) * size;

  return (
    <View
      style={[
        styles.card,
        { width: w, height: h, backgroundColor: suit.bg, borderColor: highlight ? colors.primary : suit.frame },
        boxGlow(highlight ? colors.primary : suit.frame, highlight ? 10 : 4),
      ]}
    >
      {/* thin inner line, like the circuit frame in the design */}
      <View style={[styles.inner, { borderColor: suit.frame }]} />

      {/* top-left corner */}
      <View style={[styles.corner, { top: 4 * size, left: 5 * size }]}>
        <Text style={[styles.rank, { color: suit.main, fontSize: 10 * size }, textGlow(suit.main, 4)]}>
          {card.rank}
        </Text>
        <Text style={{ color: suit.main, fontSize: 11 * size }}>{symbol}</Text>
      </View>

      {/* bottom-right corner (upside down) */}
      <View style={[styles.corner, { bottom: 4 * size, right: 5 * size, transform: [{ rotate: '180deg' }] }]}>
        <Text style={[styles.rank, { color: suit.main, fontSize: 10 * size }, textGlow(suit.main, 4)]}>
          {card.rank}
        </Text>
        <Text style={{ color: suit.main, fontSize: 11 * size }}>{symbol}</Text>
      </View>

      {/* middle: pips for number cards and aces, a big letter for J / Q / K */}
      <View style={{ position: 'absolute', left: areaX, top: areaY, width: areaW, height: areaH }}>
        {isFace ? (
          <View style={styles.royal}>
            <Text style={[styles.royalLetter, { color: suit.main, fontSize: 26 * size }, textGlow(suit.main, 8)]}>
              {card.rank}
            </Text>
            <Text style={{ color: suit.main, fontSize: 18 * size, ...textGlow(suit.main, 8) }}>{symbol}</Text>
          </View>
        ) : (
          PIP_LAYOUT[card.rank].map(([x, y], i) => (
            <Text
              key={i}
              style={[
                styles.pip,
                {
                  width: fs * 1.4,
                  height: fs * 1.4,
                  lineHeight: fs * 1.4,
                  fontSize: fs,
                  color: suit.main,
                  left: x * areaW - fs * 0.7,
                  top: y * areaH - fs * 0.7,
                },
                textGlow(suit.main, 6),
              ]}
            >
              {symbol}
            </Text>
          ))
        )}
      </View>
    </View>
  );
}

export function CardBack({ size = 1, style }) {
  const w = CARD_W * size;
  const h = CARD_H * size;
  const big = size >= 1; // the small card-count icons skip the fine detail
  return (
    <View style={[styles.card, styles.back, { width: w, height: h }, boxGlow(colors.cardBackLine, 4), style]}>
      <View style={[styles.inner, { borderColor: colors.cardBackLine }]} />
      {big && <Text style={[styles.backTab, { fontSize: 11 * size }]}>INSERT COIN</Text>}
      <Text style={[styles.backText, { fontSize: 14 * size }, textGlow(colors.primary, 8)]}>502</Text>
    </View>
  );
}

// A card in the player's hand. `playable` lifts the card and makes it glow,
// `dim` greys it out, `onPress` plays it.
export default function PlayingCard({ card, playable, dim, disabled, onPress }) {
  const lift = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    lift.value = withTiming(playable ? -8 : 0, { duration: 180 });
  }, [playable, lift]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value }, { scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => {
        scale.value = withTiming(0.96, { duration: 80 });
      }}
      onPressOut={() => {
        scale.value = withTiming(1, { duration: 120 });
      }}
      style={[animStyle, { opacity: dim ? 0.45 : 1 }]}
    >
      <CardFace card={card} highlight={playable} />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.md,
    borderWidth: 2,
    overflow: 'visible',
  },
  inner: {
    position: 'absolute',
    top: 3,
    left: 3,
    right: 3,
    bottom: 3,
    borderWidth: 1,
    borderRadius: radius.sm,
    opacity: 0.35,
  },
  corner: { position: 'absolute', alignItems: 'center', width: 16 },
  rank: { fontFamily: fonts.pixel },
  pip: { position: 'absolute', textAlign: 'center', includeFontPadding: false },
  royal: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  royalLetter: { fontFamily: fonts.pixel },
  back: {
    backgroundColor: colors.cardBackBg,
    borderColor: colors.cardBackLine,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backTab: {
    position: 'absolute',
    top: 5,
    fontFamily: fonts.body,
    color: colors.textDim,
  },
  backText: { fontFamily: fonts.pixel, color: colors.primary },
});
