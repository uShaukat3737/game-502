// RoundResultModal.js
// Scoreboard shown at the end of each round and at the end of the game.
// Lists every player's points this round, running total and eliminations.

import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { TARGET_SCORE } from '../game/engine';
import { colors, radius } from '../theme';
import GameButton from './GameButton';

export default function RoundResultModal({
  state,
  visible,
  humanJustOut,
  onNextRound,
  onPlayAgain,
  onHome,
}) {
  if (!visible) return null;
  const gameOver = state.phase === 'gameOver';
  const human = state.players.find((p) => p.isHuman);
  const roundWinner = state.players[state.roundWinner];
  const gameWinner = gameOver ? state.players[state.gameWinner] : null;

  let headline;
  let headColor = colors.text;
  if (gameOver) {
    const youWon = gameWinner.isHuman;
    headline = youWon ? 'You win the game! 🏆' : `${gameWinner.name} wins the game`;
    headColor = youWon ? colors.success : colors.danger;
  } else if (humanJustOut) {
    headline = 'You have been eliminated';
    headColor = colors.danger;
  } else {
    headline = roundWinner.isHuman ? 'You won the round!' : `${roundWinner.name} won the round`;
    headColor = roundWinner.isHuman ? colors.success : colors.text;
  }

  // Sort: still-in players first, then by lowest total.
  const rows = [...state.players].sort((a, b) => {
    if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
    return a.total - b.total;
  });

  return (
    <Modal transparent visible animationType="fade">
      <View style={styles.backdrop}>
        <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.box}>
          <Text style={styles.round}>
            {gameOver ? 'FINAL RESULTS' : `ROUND ${state.round} COMPLETE`}
          </Text>
          <Text style={[styles.headline, { color: headColor }]}>{headline}</Text>

          <View style={styles.headerRow}>
            <Text style={[styles.cell, styles.nameCell, styles.headText]}>Player</Text>
            <Text style={[styles.cell, styles.headText]}>Round</Text>
            <Text style={[styles.cell, styles.headText]}>Total</Text>
          </View>
          <ScrollView style={{ maxHeight: 280 }}>
            {rows.map((p, i) => (
              <Animated.View
                key={p.id}
                entering={FadeInDown.delay(120 + i * 90)}
                style={[styles.row, p.isHuman && styles.youRow]}
              >
                <Text style={[styles.cell, styles.nameCell, styles.text]} numberOfLines={1}>
                  {p.id === state.roundWinner ? '⭐ ' : ''}
                  {p.name}
                  {p.isHuman ? ' (you)' : ''}
                </Text>
                <Text style={[styles.cell, styles.text]}>
                  {p.lastRoundPoints === null ? '–' : `+${p.lastRoundPoints}`}
                </Text>
                <Text
                  style={[
                    styles.cell,
                    styles.text,
                    { fontWeight: '900' },
                    p.eliminated && { color: colors.danger },
                  ]}
                >
                  {p.eliminated ? `${p.total} ✖` : p.total}
                </Text>
              </Animated.View>
            ))}
          </ScrollView>
          <Text style={styles.note}>Reach {TARGET_SCORE} points and you are out.</Text>

          <View style={styles.buttons}>
            {!gameOver && (
              <GameButton
                title={human.eliminated ? 'Watch next round' : 'Next round'}
                onPress={onNextRound}
                style={styles.btn}
              />
            )}
            {(gameOver || human.eliminated) && (
              <GameButton title="Play again" variant="accent" onPress={onPlayAgain} style={styles.btn} />
            )}
            <GameButton title="Main menu" variant="ghost" onPress={onHome} style={styles.btn} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5,8,18,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  box: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.bgAlt,
    borderRadius: radius.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  round: { color: colors.accent, fontWeight: '900', letterSpacing: 2, fontSize: 12, textAlign: 'center' },
  headline: { fontSize: 22, fontWeight: '900', textAlign: 'center', marginVertical: 10 },
  headerRow: { flexDirection: 'row', paddingHorizontal: 10, marginTop: 6, marginBottom: 4 },
  headText: { color: colors.textDim, fontSize: 12, fontWeight: '700' },
  row: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    marginBottom: 6,
  },
  youRow: { borderWidth: 1.5, borderColor: colors.primary },
  cell: { flex: 1, textAlign: 'right' },
  nameCell: { flex: 2, textAlign: 'left' },
  text: { color: colors.text, fontSize: 15 },
  note: { color: colors.textDim, fontSize: 12, textAlign: 'center', marginTop: 6 },
  buttons: { marginTop: 14 },
  btn: { marginTop: 8 },
});
