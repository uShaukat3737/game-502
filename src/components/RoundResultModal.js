// RoundResultModal.js
// Scoreboard shown at the end of each round and at the end of the game.
// Lists every player's points this round, running total and eliminations.

import React from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { TARGET_SCORE } from '../game/engine';
import { colors, fonts, radius, textGlow } from '../theme';
import GameButton from './GameButton';
import NeonPanel from './NeonPanel';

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
    headline = youWon ? 'YOU WIN THE GAME!' : `${gameWinner.name.toUpperCase()} WINS THE GAME`;
    headColor = youWon ? colors.success : colors.danger;
  } else if (humanJustOut) {
    headline = 'YOU ARE OUT';
    headColor = colors.danger;
  } else {
    headline = roundWinner.isHuman ? 'YOU WON THE ROUND!' : `${roundWinner.name.toUpperCase()} WON THE ROUND`;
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
        <Animated.View entering={FadeIn.duration(250)} style={styles.box}>
          <NeonPanel title={gameOver ? 'FINAL RESULTS' : `ROUND ${state.round} COMPLETE`} color={headColor === colors.text ? colors.primary : headColor}>
            <Text style={[styles.headline, { color: headColor }, textGlow(headColor, 8)]}>{headline}</Text>

            <View style={styles.headerRow}>
              <Text style={[styles.cell, styles.nameCell, styles.headText]}>PLAYER</Text>
              <Text style={[styles.cell, styles.headText]}>ROUND</Text>
              <Text style={[styles.cell, styles.headText]}>TOTAL</Text>
            </View>
            <ScrollView style={{ maxHeight: 260 }}>
              {rows.map((p, i) => (
                <Animated.View
                  key={p.id}
                  entering={FadeIn.delay(100 + i * 60).duration(250)}
                  style={[styles.row, p.isHuman && styles.youRow]}
                >
                  <Text style={[styles.cell, styles.nameCell, styles.text]} numberOfLines={1}>
                    {p.id === state.roundWinner ? '* ' : ''}
                    {p.name}
                    {p.isHuman ? ' (you)' : ''}
                  </Text>
                  <Text style={[styles.cell, styles.text]}>
                    {p.lastRoundPoints === null ? '-' : `+${p.lastRoundPoints}`}
                  </Text>
                  <Text style={[styles.cell, styles.text, styles.total, p.eliminated && { color: colors.danger }]}>
                    {p.eliminated ? `${p.total} X` : p.total}
                  </Text>
                </Animated.View>
              ))}
            </ScrollView>
            <Text style={styles.note}>Reach {TARGET_SCORE} points and you are out.</Text>

            <View style={styles.buttons}>
              {!gameOver && (
                <GameButton
                  title={human.eliminated ? 'WATCH NEXT ROUND' : 'NEXT ROUND'}
                  onPress={onNextRound}
                  style={styles.btn}
                />
              )}
              {(gameOver || human.eliminated) && (
                <GameButton title="PLAY AGAIN" variant="accent" onPress={onPlayAgain} style={styles.btn} />
              )}
              <GameButton title="MAIN MENU" variant="ghost" onPress={onHome} style={styles.btn} />
            </View>
          </NeonPanel>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(3,5,14,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  box: { width: '100%', maxWidth: 420 },
  headline: { fontFamily: fonts.pixel, fontSize: 13, lineHeight: 20, textAlign: 'center', marginBottom: 12 },
  headerRow: { flexDirection: 'row', paddingHorizontal: 10, marginBottom: 6 },
  headText: { color: colors.textDim, fontFamily: fonts.pixel, fontSize: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: 'transparent',
    marginBottom: 6,
  },
  youRow: { borderColor: colors.primary },
  cell: { flex: 1, textAlign: 'right' },
  nameCell: { flex: 2, textAlign: 'left' },
  text: { color: colors.text, fontFamily: fonts.body, fontSize: 22 },
  total: { color: colors.primary },
  note: { color: colors.textDim, fontFamily: fonts.body, fontSize: 18, textAlign: 'center', marginTop: 6 },
  buttons: { marginTop: 12 },
  btn: { marginTop: 8 },
});
