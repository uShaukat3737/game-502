// GameScreen.js
// The game table. Holds the game state, runs the computer players' turns,
// handles your taps, and saves the result to history when the game ends.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  FadeIn,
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
import { isJack, isWild, RANKS, SUIT_NAME, SUIT_SYMBOL, SUITS } from '../game/deck';
import { saveGameResult } from '../services/historyService';
import PlayingCard, { CardBack, CardFace } from '../components/PlayingCard';
import OpponentSeat from '../components/OpponentSeat';
import SuitPicker from '../components/SuitPicker';
import RoundResultModal from '../components/RoundResultModal';
import GameButton from '../components/GameButton';
import ArcadeBackground from '../components/ArcadeBackground';
import ScoreBar from '../components/ScoreBar';
import AudioToggles from '../components/AudioToggles';
import { playSound } from '../services/soundService';
import { boxGlow, colors, fonts, radius, suitColors, textGlow } from '../theme';

const AI_NAMES = ['Nova', 'Blaze', 'Echo', 'Rook', 'Zara'];
const AI_DELAY = 900; // ms the computer "thinks" before moving
const HUMAN = 0; // the human is always player 0
const POPUP_MS = 1600; // how long a "+2" popup stays on a bot's seat
const LOG_LINES = 3; // how many recent moves are listed on the table

// Sort your hand by suit, then rank, so it's easier to read.
const sortHand = (hand) =>
  [...hand].sort((a, b) =>
    a.suit === b.suit
      ? RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank)
      : SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit)
  );

// Which sound goes with the card that was just played?
function cardSoundName(state) {
  if (isWild(topCard(state))) return 'wild';
  if (state.pending) return state.pending.type === 'skip' ? 'skip' : 'penalty';
  return 'cardPlay';
}

// Which sound goes with the end of a round or game (from the human's point of view)?
function resultSoundName(state) {
  if (state.phase === 'gameOver') return state.players[state.gameWinner].isHuman ? 'gameWin' : 'gameOver';
  if (state.roundWinner === HUMAN) return 'roundWin';
  return state.players[HUMAN].eliminated ? 'gameOver' : 'roundLose';
}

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
  const [seatPopup, setSeatPopup] = useState(null); // { playerId, text, danger } shown briefly on a bot's seat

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

  // ---- Sound effects --------------------------------------------------------
  // Work out what just happened by comparing this state with the previous one.
  const prevGameRef = useRef(game);
  useEffect(() => {
    const prev = prevGameRef.current;
    prevGameRef.current = game;
    // Nothing to compare after a restart, and no sound for dealing a new round.
    if (!prev || prev === game || prev.phase !== 'playing') return;

    const cardWasPlayed = game.discardPile.length > prev.discardPile.length;
    const someoneDrew = game.players.some((p, i) => p.hand.length > prev.players[i].hand.length);
    let moveSound = null;
    if (cardWasPlayed) moveSound = cardSoundName(game);
    else if (someoneDrew) moveSound = 'cardDraw';
    if (moveSound) playSound(moveSound);

    // Show what a computer player just took: cards drawn (a penalty shows in red) or a skip.
    const actor = prev.current;
    if (!cardWasPlayed && actor !== HUMAN) {
      const gained = game.players[actor].hand.length - prev.players[actor].hand.length;
      if (gained > 0) {
        setSeatPopup({ playerId: actor, text: `+${gained}`, danger: gained > 1 });
      } else if (prev.pending && prev.pending.type === 'skip') {
        setSeatPopup({ playerId: actor, text: 'SKIP', danger: true });
      }
    }

    // Round or game just ended: play the jingle a moment after the card sound.
    if (game.phase !== 'playing') playSound(resultSoundName(game), moveSound ? 450 : 0);
  }, [game]);

  // The seat popup disappears by itself after a moment.
  useEffect(() => {
    if (!seatPopup) return undefined;
    const timer = setTimeout(() => setSeatPopup(null), POPUP_MS);
    return () => clearTimeout(timer);
  }, [seatPopup]);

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
    prevGameRef.current = null; // so the sound effect check skips this reset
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
    playSound('invalid');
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
  else status = `${currentName} is thinking...`;

  return (
    <ArcadeBackground>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <View style={styles.topLeft}>
            <GameButton title="MENU" small variant="ghost" onPress={confirmQuit} />
            <AudioToggles />
          </View>
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.roundLabel}>ROUND</Text>
            <Text style={styles.roundNum}>{game.round}</Text>
          </View>
          <GameButton title="RESTART" small variant="secondary" onPress={confirmRestart} />
        </View>

        {/* Opponents */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.opponents}
          style={{ flexGrow: 0 }}
        >
          {opponentsList.map((p) => (
            <OpponentSeat
              key={p.id}
              player={p}
              isTurn={game.phase === 'playing' && game.current === p.id}
              popup={seatPopup && seatPopup.playerId === p.id ? seatPopup : null}
            />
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
              <Text style={styles.pileLabel}>DRAW · {game.drawPile.length}</Text>
            </Pressable>

            <View style={styles.pileCol}>
              <Animated.View key={top.id + game.discardPile.length} entering={ZoomIn.duration(250)}>
                <CardFace card={top} size={1.25} />
              </Animated.View>
              <Text style={styles.pileLabel}>DISCARD</Text>
            </View>
          </View>

          {showSuitChip && (
            <Animated.View entering={FadeIn} style={styles.suitChip}>
              <Text style={styles.suitChipText}>
                Suit to follow:{' '}
                <Text style={{ color: suitColors[game.activeSuit].main, fontSize: 24 }}>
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

          {/* The most recent moves, newest first. Older lines are dimmer. */}
          <View style={styles.log}>
            {game.log.slice(0, LOG_LINES).map((line, i) => (
              <Text key={`${game.log.length}-${i}`} style={[styles.logLine, i === 0 && styles.logNewest]} numberOfLines={1}>
                {line}
              </Text>
            ))}
          </View>
        </View>

        {/* Your area */}
        <View style={[styles.myArea, isMyTurn && styles.myAreaActive]}>
          <Animated.View style={[styles.statusRow, shakeStyle]}>
            <Text style={[styles.status, isMyTurn && { color: colors.primary, ...textGlow(colors.primary, 6) }]}>
              {status}
            </Text>
          </Animated.View>
          <View style={styles.meRow}>
            <Text style={styles.meName}>{me.name.toUpperCase()}</Text>
            <Text style={styles.meCount}>
              {me.total} pts · {me.hand.length} cards
            </Text>
          </View>
          <ScoreBar total={me.total} height={8} style={styles.meBar} />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.hand}
          >
            {sortHand(me.hand).map((card, i) => (
              <Animated.View
                key={card.id}
                entering={FadeIn.delay(i * 30).duration(250)}
                layout={LinearTransition.duration(200)}
                style={{ marginLeft: i === 0 ? 0 : me.hand.length > 7 ? -18 : 4 }}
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
            title={isMyTurn ? drawActionLabel(game).toUpperCase() : 'WAITING...'}
            variant={isMyTurn && myPlayable.length === 0 ? 'primary' : 'secondary'}
            disabled={!isMyTurn}
            silent // the draw sound plays instead of the click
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
    </ArcadeBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  topLeft: { flexDirection: 'row', gap: 6 },
  roundLabel: { color: colors.textDim, fontFamily: fonts.pixel, fontSize: 8 },
  roundNum: { color: colors.primary, fontFamily: fonts.pixel, fontSize: 20, marginTop: 4, ...textGlow(colors.primary, 8) },
  opponents: { paddingHorizontal: 10, paddingVertical: 6 },
  table: {
    flex: 1,
    marginHorizontal: 14,
    marginVertical: 8,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(12,19,48,0.85)',
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  piles: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center' },
  pileCol: { alignItems: 'center', marginHorizontal: 18 },
  pileLabel: { color: colors.textDim, fontFamily: fonts.pixel, fontSize: 8, marginTop: 12 },
  drawHint: { borderColor: colors.primary, ...boxGlow(colors.primary, 10) },
  suitChip: {
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 2,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  suitChipText: { color: colors.textDim, fontFamily: fonts.body, fontSize: 20 },
  pendingBanner: {
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,59,78,0.15)',
    borderWidth: 1.5,
    borderColor: colors.danger,
  },
  pendingText: { color: colors.danger, fontFamily: fonts.body, fontSize: 20 },
  log: { marginTop: 10, alignItems: 'center', alignSelf: 'stretch' },
  logLine: { color: colors.textDim, fontFamily: fonts.body, fontSize: 18, opacity: 0.6 },
  logNewest: { color: colors.text, fontSize: 20, opacity: 1 },
  myArea: {
    backgroundColor: colors.bgAlt,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 2,
    borderColor: colors.border,
  },
  myAreaActive: { borderColor: colors.primary, ...boxGlow(colors.primary, 10) },
  statusRow: { alignItems: 'center' },
  status: { color: colors.textDim, fontFamily: fonts.body, fontSize: 22 },
  meRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 4,
  },
  meName: { color: colors.text, fontFamily: fonts.pixel, fontSize: 10 },
  meCount: { color: colors.accent, fontFamily: fonts.body, fontSize: 20 },
  meBar: { marginHorizontal: 16, marginTop: 4 },
  hand: { paddingHorizontal: 14, paddingTop: 22, paddingBottom: 6, alignItems: 'flex-end' },
  drawBtn: { marginHorizontal: 16, marginTop: 6 },
});
