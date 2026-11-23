// OpponentSeat.js
// Shows one computer opponent: avatar, name, number of cards and total score.
// The seat pulses while it is that player's turn.

import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { TARGET_SCORE } from '../game/engine';
import { colors, radius } from '../theme';
import { CardBack } from './PlayingCard';

export default function OpponentSeat({ player, isTurn }) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (isTurn) {
      pulse.value = withRepeat(
        withSequence(withTiming(1.07, { duration: 450 }), withTiming(1, { duration: 450 })),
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
        player.eliminated && styles.out,
        animStyle,
      ]}
    >
      <View style={[styles.avatar, isTurn && { backgroundColor: colors.primary }]}>
        <Text style={styles.avatarText}>{player.name.charAt(0)}</Text>
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {player.name}
      </Text>
      {player.eliminated ? (
        <Text style={styles.outText}>OUT</Text>
      ) : (
        <View style={styles.cardsRow}>
          <CardBack size={0.32} />
          <Text style={styles.count}>×{player.hand.length}</Text>
        </View>
      )}
      <Text style={[styles.score, danger && { color: colors.danger }]}>{player.total} pts</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  seat: {
    width: 88,
    alignItems: 'center',
    paddingVertical: 8,
    marginHorizontal: 4,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  active: { borderColor: colors.primary },
  out: { opacity: 0.4 },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  avatarText: { color: colors.text, fontWeight: '900', fontSize: 16 },
  name: { color: colors.text, fontWeight: '700', fontSize: 12, maxWidth: 80 },
  cardsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  count: { color: colors.text, fontWeight: '800', marginLeft: 4 },
  outText: { color: colors.danger, fontWeight: '900', marginTop: 6 },
  score: { color: colors.textDim, fontSize: 11, marginTop: 4, fontWeight: '600' },
});
