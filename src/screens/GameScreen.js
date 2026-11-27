// GameScreen.js
// The game table. Holds the game state, runs the computer players' turns,
// handles your taps, and saves the result to history when the game ends.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  FadeIn,
  FadeInUp,
  FadeOut,
  LinearTransition,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {
  canPlayCard,
  continueToNextRound,
  createGame,
  drawActionLabel,
  drawOrAccept,
  playCard,
  topCard,
} from '../game/engine';
import { chooseAiMove } from '../game/ai';
import { isJack, isRedSuit, RANKS, SUIT_NAME, SUIT_SYMBOL, SUITS } from '../game/deck';
import { saveGameResult } from '../services/historyService';
import PlayingCard, { CardBack, CardFace } from '../components/PlayingCard';
import OpponentSeat from '../components/OpponentSeat';
import SuitPicker from '../components/SuitPicker';
import RoundResultModal from '../components/RoundResultModal';
import GameButton from '../components/GameButton';
import { colors, radius } from '../theme';

const AI_NAMES = ['Nova', 'Blaze', 'Echo', 'Rook', 'Zara'];
const AI_DELAY = 900; // ms the computer "thinks" before moving
const HUMAN = 0; // the human is always player 0

// Sort your hand by suit, then rank, so it's easier to read.
const sortHand = (hand) =>
  [...hand].sort((a, b) =>
    a.suit === b.suit
      ? RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank)
      : SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit)
  );

function pendingText(pending) {
  if (!pending) return null;
  if (pending.type === 'draw2') {
    return pending.roundWinner !== undefined
      ? `Final-card penalty · take +${pending.amount}; round ends`
      : `+${pending.amount} pending · answer with any 2`;
  }
  if (pending.type === 'ace') {
    return pending.roundWinner !== undefined
      ? 'Final-card penalty · take +5; round ends'
      : '+5 pending (A♠) · answer with any Ace';
  }
  return 'Skip pending · answer with an 8';
}

export default function GameScreen({ navigation, route }) {
  const { playerName = 'Player', opponents = 3 } = route.params || {};

  const playerDefs = useMemo(
    () => [
      { name: playerName, isHuman: true },
      ...AI_NAMES.slice(0, opponents).map((n) => ({ name: n, isHuman: false })),
    ],
    [playerName, opponents]
  );

  const [game, setGame] = useState(() => createGame(playerDefs));
  const [jackToPlay, setJackToPlay] = useState(null); // card id waiting for a suit choice
  const savedRef = useRef(false); // makes sure each game is saved only once

  const me = game.players[HUMAN];
  const top = topCard(game);
  const isMyTurn = game.phase === 'playing' && game.current === HUMAN && !me.eliminated;
  const myPlayable = isMyTurn ? me.hand.filter((c) => canPlayCard(game, c)) : [];

  // ---- Computer turns -----------------------------------------------------
  useEffect(() => {
    if (game.phase !== 'playing') return undefined;
    const current = game.players[game.current];
    if (current.isHuman) return undefined;

    const timer = setTimeout(() => {
      setGame((g) => {
        if (g.phase !== 'playing' || g.current !== current.id) return g;
        const move = chooseAiMove(g, g.current);
        return move.type === 'play'
          ? playCard(g, g.current, move.cardId, move.suit)
          : drawOrAccept(g, g.current);
      });
    }, AI_DELAY);
    return () => clearTimeout(timer);
  }, [game]);

  // ---- Save to history when the game ends (or when you are knocked out) ----
  useEffect(() => {
    if (savedRef.current) return;
    const humanOut = me.eliminated;
    if (game.phase !== 'gameOver' && !humanOut) return;
    savedRef.current = true;

    const winner = game.phase === 'gameOver' ? game.players[game.gameWinner] : null;
    saveGameResult({
      playerName: me.name,
      result: winner && winner.isHuman ? 'win' : 'lose',
      winnerName: winner ? winner.name : null,
      rounds: game.round,
      yourScore: me.total,
      playerCount: game.players.length,
      scores: game.players.map((p) => ({ name: p.name, total: p.total, eliminated: p.eliminated })),
    }).catch((e) => console.warn('Could not save game', e));
  }, [game, me]);

  // ---- Your actions --------------------------------------------------------
  const onCardPress = (card) => {
    if (!isMyTurn) return;
    if (!canPlayCard(game, card)) {
      shake();
      return;
    }
    if (isJack(card)) {
      setJackToPlay(card.id); // ask which suit first
      return;
    }
    setGame((g) => playCard(g, HUMAN, card.id));
  };

  const onSuitPicked = (suit) => {
    const id = jackToPlay;
    setJackToPlay(null);
    setGame((g) => playCard(g, HUMAN, id, suit));
  };

  const onDraw = () => {
    if (!isMyTurn) return;
    setGame((g) => drawOrAccept(g, HUMAN));
  };

  const restart = useCallback(() => {
    savedRef.current = false;
    setJackToPlay(null);
    setGame(createGame(playerDefs));
  }, [playerDefs]);

  const confirmRestart = () =>
    Alert.alert('Restart game?', 'All scores will be reset.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Restart', style: 'destructive', onPress: restart },
    ]);

  const confirmQuit = () => {
    if (game.phase === 'gameOver') return navigation.goBack();
    Alert.alert('Leave game?', 'This game will not be finished.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => navigation.goBack() },
    ]);
  };

  // Little shake on the status bar when you tap a card you can't play.
  const shakeX = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shakeX.value }] }));
  const shake = () => {
    shakeX.value = withSequence(
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 50 }),
      withTiming(-5, { duration: 50 }),
      withTiming(0, { duration: 50 })
    );
  };

  // ---- Render --------------------------------------------------------------
  const opponentsList = game.players.filter((p) => !p.isHuman);
  const currentName = game.players[game.current].name;
  const showSuitChip = isJack(top);
  const humanJustOut = me.eliminated && me.lastRoundPoints !== null;

  let status;
  if (game.phase !== 'playing') status = 'Round over';
  else if (me.eliminated) status = `Spectating · ${currentName} is playing`;
  else if (isMyTurn) status = myPlayable.length ? 'Your turn · tap a glowing card' : 'Your turn · no playable card, draw';
  else status = `${currentName} is thinking…`;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <GameButton title="✕ Menu" small variant="ghost" onPress={confirmQuit} />
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.roundLabel}>ROUND</Text>
          <Text style={styles.roundNum}>{game.round}</Text>
        </View>
        <GameButton title="↻ Restart" small variant="secondary" onPress={confirmRestart} />
      </View>

      {/* Opponents */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.opponents}
        style={{ flexGrow: 0 }}
      >
        {opponentsList.map((p) => (
          <OpponentSeat key={p.id} player={p} isTurn={game.phase === 'playing' && game.current === p.id} />
        ))}
      </ScrollView>

      {/* Table centre */}
      <View style={styles.table}>
        <View style={styles.piles}>
          <Pressable onPress={onDraw} disabled={!isMyTurn} style={styles.pileCol}>
            <View>
              <CardBack size={1.25} style={{ position: 'absolute', top: 4, left: 4 }} />
              <CardBack size={1.25} style={isMyTurn && myPlayable.length === 0 ? styles.drawHint : null} />
            </View>
            <Text style={styles.pileLabel}>Draw · {game.drawPile.length}</Text>
          </Pressable>

          <View style={styles.pileCol}>
            <Animated.View key={top.id + game.discardPile.length} entering={ZoomIn.springify().damping(13)}>
              <CardFace card={top} size={1.25} />
            </Animated.View>
            <Text style={styles.pileLabel}>Discard</Text>
          </View>
        </View>

        {showSuitChip && (
          <Animated.View entering={FadeIn} style={styles.suitChip}>
            <Text style={styles.suitChipText}>
              Suit to follow:{' '}
              <Text style={{ color: isRedSuit(game.activeSuit) ? '#FF6B81' : colors.text, fontSize: 18 }}>
                {SUIT_SYMBOL[game.activeSuit]} {SUIT_NAME[game.activeSuit]}
              </Text>
            </Text>
          </Animated.View>
        )}

        {game.pending && (
          <Animated.View entering={ZoomIn} exiting={FadeOut} style={styles.pendingBanner}>
            <Text style={styles.pendingText}>{pendingText(game.pending)}</Text>
          </Animated.View>
        )}

        <Text style={styles.lastAction} numberOfLines={2}>
          {game.lastAction}
        </Text>
      </View>

      {/* Your area */}
      <View style={[styles.myArea, isMyTurn && styles.myAreaActive]}>
        <Animated.View style={[styles.statusRow, shakeStyle]}>
          <Text style={[styles.status, isMyTurn && { color: colors.primary }]}>{status}</Text>
        </Animated.View>
        <View style={styles.meRow}>
          <Text style={styles.meName}>
            {me.name} · <Text style={{ color: colors.accent }}>{me.total} pts</Text>
          </Text>
          <Text style={styles.meCount}>{me.hand.length} cards</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.hand}
        >
          {sortHand(me.hand).map((card, i) => (
            <Animated.View
              key={card.id}
              entering={FadeInUp.delay(i * 40)}
              layout={LinearTransition.springify().damping(16)}
              style={{ marginLeft: i === 0 ? 0 : me.hand.length > 8 ? -16 : 4 }}
            >
              <PlayingCard
                card={card}
                playable={isMyTurn && canPlayCard(game, card)}
                dim={isMyTurn && !canPlayCard(game, card)}
                onPress={() => onCardPress(card)}
              />
            </Animated.View>
          ))}
        </ScrollView>

        <GameButton
          title={isMyTurn ? drawActionLabel(game) : 'Waiting…'}
          variant={isMyTurn && myPlayable.length === 0 ? 'primary' : 'secondary'}
          disabled={!isMyTurn}
          onPress={onDraw}
          style={styles.drawBtn}
        />
      </View>

      <SuitPicker visible={!!jackToPlay} onPick={onSuitPicked} onCancel={() => setJackToPlay(null)} />

      <RoundResultModal
        state={game}
        visible={game.phase !== 'playing'}
        humanJustOut={humanJustOut}
        onNextRound={() => setGame((g) => continueToNextRound(g))}
        onPlayAgain={restart}
        onHome={() => navigation.goBack()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  roundLabel: { color: colors.textDim, fontSize: 10, fontWeight: '800', letterSpacing: 2 },
  roundNum: { color: colors.text, fontSize: 22, fontWeight: '900', marginTop: -2 },
  opponents: { paddingHorizontal: 10, paddingVertical: 6 },
  table: {
    flex: 1,
    marginHorizontal: 14,
    marginVertical: 8,
    borderRadius: 120,
    backgroundColor: colors.bgAlt,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  piles: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center' },
  pileCol: { alignItems: 'center', marginHorizontal: 18 },
  pileLabel: { color: colors.textDim, fontSize: 12, marginTop: 10, fontWeight: '700' },
  drawHint: { borderWidth: 3, borderColor: colors.primary, borderRadius: radius.sm + 2 },
  suitChip: {
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceLight,
  },
  suitChipText: { color: colors.textDim, fontWeight: '700' },
  pendingBanner: {
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,84,112,0.18)',
    borderWidth: 1,
    borderColor: colors.danger,
  },
  pendingText: { color: colors.danger, fontWeight: '800', fontSize: 13 },
  lastAction: { color: colors.text, marginTop: 12, textAlign: 'center', fontSize: 13, opacity: 0.85 },
  myArea: {
    backgroundColor: colors.bgAlt,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 2,
    borderColor: colors.border,
  },
  myAreaActive: { borderColor: colors.primary },
  statusRow: { alignItems: 'center' },
  status: { color: colors.textDim, fontWeight: '800', fontSize: 14 },
  meRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 4,
  },
  meName: { color: colors.text, fontWeight: '800' },
  meCount: { color: colors.textDim, fontWeight: '600' },
  hand: { paddingHorizontal: 14, paddingTop: 22, paddingBottom: 6, alignItems: 'flex-end' },
  drawBtn: { marginHorizontal: 16, marginTop: 6 },
});
