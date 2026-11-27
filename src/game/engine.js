// engine.js
// The complete rules of 502 as PURE functions.
// Every function takes the current game state and returns a NEW state,
// so React can re-render whenever it changes. No UI code lives here.

import {
  createDeck,
  shuffle,
  handPoints,
  isAceOfSpades,
  isInvalidStartCard,
  isJack,
  isSevenOfHearts,
  isWild,
  SUIT_NAME,
  SUIT_SYMBOL,
} from './deck';

export const TARGET_SCORE = 502; // reaching this total eliminates a player
export const HAND_SIZE = 7;

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const cardLabel = (c) => `${c.rank}${SUIT_SYMBOL[c.suit]}`;

export const topCard = (state) => state.discardPile[state.discardPile.length - 1];

export const activePlayers = (state) => state.players.filter((p) => !p.eliminated);

// Index of the next player still in the game (play always goes one direction).
export function nextPlayerIndex(state, from) {
  const n = state.players.length;
  for (let step = 1; step <= n; step++) {
    const idx = (from + step) % n;
    if (!state.players[idx].eliminated) return idx;
  }
  return from;
}

// Copy state deeply enough that we never mutate the previous one.
function clone(state) {
  return {
    ...state,
    players: state.players.map((p) => ({ ...p, hand: [...p.hand] })),
    drawPile: [...state.drawPile],
    discardPile: [...state.discardPile],
    log: [...state.log],
    pending: state.pending ? { ...state.pending } : null,
  };
}

function addLog(s, text) {
  s.log = [text, ...s.log].slice(0, 30);
  s.lastAction = text;
}

// Draw `count` cards for player `idx`. If the draw pile runs out,
// every discarded card except the top one is reshuffled into a new draw pile.
function drawCards(s, idx, count) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (s.drawPile.length === 0) {
      if (s.discardPile.length <= 1) break; // nothing left anywhere
      const top = s.discardPile.pop();
      s.drawPile = shuffle(s.discardPile);
      s.discardPile = [top];
      addLog(s, 'Draw pile empty: discard pile reshuffled');
    }
    s.players[idx].hand.push(s.drawPile.pop());
    drawn++;
  }
  return drawn;
}

// ---------------------------------------------------------------------------
// Game / round setup
// ---------------------------------------------------------------------------

// players: [{ name, isHuman }]
export function createGame(playerDefs) {
  const players = playerDefs.map((p, i) => ({
    id: i,
    name: p.name,
    isHuman: !!p.isHuman,
    hand: [],
    total: 0, // running score across rounds
    lastRoundPoints: null,
    eliminated: false,
  }));
  const base = {
    players,
    drawPile: [],
    discardPile: [],
    current: 0,
    activeSuit: null,
    pending: null,
    round: 0,
    phase: 'playing', // 'playing' | 'roundOver' | 'gameOver'
    roundWinner: null,
    gameWinner: null,
    log: [],
    lastAction: '',
  };
  // Round one: the first player to join the table (the human, index 0) starts.
  return startRound(base, 0);
}

export function startRound(prev, starter) {
  const s = clone(prev);
  s.round += 1;
  s.phase = 'playing';
  s.pending = null;
  s.roundWinner = null;
  s.log = [];

  let deck = shuffle(createDeck());
  s.players.forEach((p) => {
    p.hand = [];
  });

  // Deal 7 cards to every player still in the game.
  for (let r = 0; r < HAND_SIZE; r++) {
    s.players.forEach((p) => {
      if (!p.eliminated) p.hand.push(deck.pop());
    });
  }

  // Turn up the first card. Special start cards go to the bottom of the deck.
  let first = deck.pop();
  while (isInvalidStartCard(first)) {
    deck.unshift(first);
    first = deck.pop();
  }

  s.drawPile = deck;
  s.discardPile = [first];
  s.activeSuit = first.suit;
  s.current = starter;
  addLog(s, `Round ${s.round}: ${s.players[starter].name} starts on ${cardLabel(first)}`);
  return s;
}

// Starter for the next round: the active player with the fewest points last round.
export function nextRoundStarter(state) {
  let best = null;
  state.players.forEach((p, i) => {
    if (p.eliminated) return;
    if (best === null || p.lastRoundPoints < state.players[best].lastRoundPoints) best = i;
  });
  return best ?? 0;
}

// ---------------------------------------------------------------------------
// Move legality
// ---------------------------------------------------------------------------

export function canPlayCard(state, card) {
  const { pending } = state;

  // A penalty is waiting: only the matching card type may answer it.
  // (A Jack or the 7♥ can NOT cancel a pending penalty.)
  if (pending) {
    if (pending.roundWinner !== undefined) return false;
    if (pending.type === 'draw2') return card.rank === '2';
    if (pending.type === 'ace') return card.rank === 'A';
    if (pending.type === 'skip') return card.rank === '8';
    return false;
  }

  if (isWild(card)) return true; // Jack and 7♥ can go on anything

  const top = topCard(state);
  if (isJack(top)) {
    // After a Jack the next player must follow the named suit.
    return card.suit === state.activeSuit;
  }
  return card.suit === state.activeSuit || card.rank === top.rank;
}

export const playableCards = (state, playerIdx) =>
  state.players[playerIdx].hand.filter((c) => canPlayCard(state, c));

// Label for the "draw" button so the player knows what accepting means.
export function drawActionLabel(state) {
  const { pending } = state;
  if (!pending) return 'Draw 1';
  if (pending.type === 'skip') return 'Accept skip';
  return `Take +${pending.amount}`;
}

// ---------------------------------------------------------------------------
// Moves
// ---------------------------------------------------------------------------

// Play a card. `chosenSuit` is only used when the card is a Jack.
export function playCard(prev, playerIdx, cardId, chosenSuit) {
  if (prev.phase !== 'playing' || prev.current !== playerIdx) return prev;
  const player = prev.players[playerIdx];
  const card = player.hand.find((c) => c.id === cardId);
  if (!card || !canPlayCard(prev, card)) return prev;

  const s = clone(prev);
  const p = s.players[playerIdx];
  p.hand = p.hand.filter((c) => c.id !== cardId);
  s.discardPile.push(card);

  // 7♥ ends the round at once, and whoever played it wins the round.
  // Unlike emptying your hand, the winner's own remaining cards still count against them.
  if (isSevenOfHearts(card)) {
    addLog(s, `${p.name} played 7♥ and ends the round!`);
    return endRound(s, playerIdx, true);
  }

  // Apply the card's effect.
  let msg = `${p.name} played ${cardLabel(card)}`;
  s.activeSuit = card.suit;
  if (card.rank === '2') {
    const amount = (s.pending && s.pending.type === 'draw2' ? s.pending.amount : 0) + 2;
    s.pending = { type: 'draw2', amount };
    msg += ` (next draws ${amount})`;
  } else if (isAceOfSpades(card) && !(s.pending && s.pending.type === 'ace')) {
    s.pending = { type: 'ace', amount: 5 };
    msg += ' (next draws 5)';
  } else if (card.rank === 'A' && s.pending && s.pending.type === 'ace') {
    msg += ' (passes the +5 penalty on)';
  } else if (card.rank === '8' && s.pending && s.pending.type === 'skip') {
    s.pending = { type: 'skip' };
    msg += ' (passes the skip on)';
  } else if (card.rank === '8') {
    s.pending = { type: 'skip' };
    msg += ' (next is skipped)';
  } else if (isJack(card)) {
    s.activeSuit = chosenSuit || card.suit;
    msg += ` and names ${SUIT_NAME[s.activeSuit]} ${SUIT_SYMBOL[s.activeSuit]}`;
  }
  addLog(s, msg);

  // Emptying your hand ends the round.
  if (p.hand.length === 0) {
    addLog(s, `${p.name} has no cards left!`);
    if (card.rank === '2' || isAceOfSpades(card)) {
      s.pending.roundWinner = playerIdx;
      s.current = nextPlayerIndex(s, playerIdx);
      return s;
    }
    return endRound(s, playerIdx);
  }

  s.current = nextPlayerIndex(s, playerIdx);
  return s;
}

// Draw one card, or accept the pending penalty. Either way the turn ends:
// a drawn card cannot be played in the same turn.
export function drawOrAccept(prev, playerIdx) {
  if (prev.phase !== 'playing' || prev.current !== playerIdx) return prev;
  const s = clone(prev);
  const p = s.players[playerIdx];

  if (s.pending) {
    const roundWinner = s.pending.roundWinner;
    if (s.pending.type === 'skip') {
      addLog(s, `${p.name} is skipped`);
    } else {
      const n = drawCards(s, playerIdx, s.pending.amount);
      addLog(s, `${p.name} takes the penalty and draws ${n}`);
    }
    s.pending = null;
    if (roundWinner !== undefined) {
      s.current = nextPlayerIndex(s, playerIdx);
      return endRound(s, roundWinner);
    }
  } else {
    const n = drawCards(s, playerIdx, 1);
    addLog(s, n ? `${p.name} drew a card` : `${p.name} could not draw (no cards left)`);
  }

  s.current = nextPlayerIndex(s, playerIdx);
  return s;
}

// ---------------------------------------------------------------------------
// Round end, scoring and elimination
// ---------------------------------------------------------------------------

// `winnerHandCounts` is true for a 7♥ win: the winner's own remaining hand
// is scored too, unlike an ordinary win by emptying your hand (0 points).
function endRound(s, winnerIdx, winnerHandCounts = false) {
  s.pending = null;
  s.roundWinner = winnerIdx;

  // Everyone adds up the cards left in their hand.
  s.players.forEach((p, i) => {
    if (p.eliminated) {
      p.lastRoundPoints = null;
      return;
    }
    const pts = i === winnerIdx && !winnerHandCounts ? 0 : handPoints(p.hand);
    p.lastRoundPoints = pts;
    p.total += pts;
  });

  // Anyone on 502 or more is out (the round winner is never eliminated that round).
  const newlyOut = [];
  s.players.forEach((p, i) => {
    if (!p.eliminated && i !== winnerIdx && p.total >= TARGET_SCORE) {
      p.eliminated = true;
      newlyOut.push(i);
    }
  });

  const remaining = activePlayers(s);
  if (remaining.length <= 1) {
    s.phase = 'gameOver';
    if (remaining.length === 1) {
      s.gameWinner = remaining[0].id;
    } else {
      // Everyone crossed 502 in the same round: the lowest total wins.
      const lowest = newlyOut.reduce((a, b) => (s.players[b].total < s.players[a].total ? b : a));
      s.gameWinner = lowest;
    }
  } else {
    s.phase = 'roundOver';
  }
  return s;
}

// Called from the "Next round" button.
export function continueToNextRound(state) {
  if (state.phase !== 'roundOver') return state;
  return startRound(state, nextRoundStarter(state));
}
