// OpponentSeat.js
// Shows one computer opponent as a small arcade "player card": name, number of
// cards in hand and a score bar towards 502. It glows and pulses on that player's turn.

import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { TARGET_SCORE } from '../game/engine';
import { boxGlow, colors, fonts, radius, textGlow } from '../theme';
import { CardBack } from './PlayingCard';
import ScoreBar from './ScoreBar';

// `popup` is an optional { text, danger } shown over the seat for a moment,
// e.g. "+2" when this player has just drawn two cards, or "SKIP".
export default function OpponentSeat({ player, isTurn, popup }) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (isTurn) {
      pulse.value = withRepeat(
        withSequence(withTiming(1.02, { duration: 900 }), withTiming(1, { duration: 900 })),
        -1,
        true
      );
    } else {
      cancelAnimation(pulse);
      pulse.value = withTiming(1);
    }
  }, [isTurn, pulse]);

  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const danger = player.total >= TARGET_SCORE * 0.75;

  return (
    <Animated.View
      style={[
        styles.seat,
        isTurn && styles.active,
        isTurn && boxGlow(colors.primary, 8),
        player.eliminated && styles.out,
        animStyle,
      ]}
    >
      <Text style={[styles.name, isTurn && { color: colors.primary }]} numberOfLines={1}>
        {player.name.toUpperCase()}
      </Text>
      {player.eliminated ? (
        <Text style={[styles.outText, textGlow(colors.danger, 6)]}>OUT</Text>
      ) : (
        <View style={styles.cardsRow}>
          <CardBack size={0.34} />
          <Text style={styles.count}>x{player.hand.length}</Text>
        </View>
      )}
      <ScoreBar total={player.total} height={7} style={styles.bar} />
      <Text style={[styles.score, danger && { color: colors.danger }]}>{player.total} PTS</Text>

      {popup && (
        <Animated.View
          entering={FadeIn.duration(150)}
          exiting={FadeOut.duration(300)}
          style={[styles.popup, { borderColor: popup.danger ? colors.danger : colors.primary }]}
        >
          <Text style={[styles.popupText, { color: popup.danger ? colors.danger : colors.primary }]}>{popup.text}</Text>
        </Animated.View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  seat: {
    width: 92,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
    marginHorizontal: 4,
    borderRadius: radius.md,
    backgroundColor: colors.bgAlt,
    borderWidth: 2,
    borderColor: colors.border,
  },
  active: { borderColor: colors.primary },
  out: { opacity: 0.4 },
  name: { color: colors.text, fontFamily: fonts.pixel, fontSize: 8, maxWidth: 80 },
  cardsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  count: { color: colors.text, fontFamily: fonts.body, fontSize: 22, marginLeft: 6 },
  outText: { color: colors.danger, fontFamily: fonts.pixel, fontSize: 12, marginTop: 8, marginBottom: 4 },
  bar: { alignSelf: 'stretch', marginTop: 4 },
  score: { color: colors.textDim, fontFamily: fonts.body, fontSize: 16, marginTop: 2 },
  popup: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radius.md,
    borderWidth: 2,
    backgroundColor: 'rgba(7,11,26,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  popupText: { fontFamily: fonts.pixel, fontSize: 16 },
});
