// ai.js
// Decision making for the computer opponents.
// The AI only uses legal moves from the engine, so it follows the same rules as you.

import { cardPoints, isJack, isSevenOfHearts, SUITS } from './deck';
import { playableCards } from './engine';

// Pick the suit the AI holds most of (used when it plays a Jack).
export function bestSuitFor(hand) {
  const counts = { S: 0, H: 0, D: 0, C: 0 };
  hand.forEach((c) => {
    if (!isJack(c)) counts[c.suit]++;
  });
  return SUITS.reduce((best, s) => (counts[s] > counts[best] ? s : best), 'S');
}

// How often (0 to 1) a bot ignores its strategy and plays a random legal card instead.
// This makes the bots beatable like a real opponent. Use 0 for the strongest bots.
export const AI_MISTAKE_CHANCE = 0.5;

// Returns { type: 'play', cardId, suit } or { type: 'draw' }.
export function chooseAiMove(state, playerIdx) {
  const hand = state.players[playerIdx].hand;
  const options = playableCards(state, playerIdx);

  if (options.length === 0) return { type: 'draw' };

  // Penalty waiting: answer it if possible (pass it on instead of drawing).
  if (state.pending) {
    const pick = [...options].sort((a, b) => cardPoints(a) - cardPoints(b))[0];
    return { type: 'play', cardId: pick.id };
  }

  // The 7♥ wins the round instantly, so play it.
  const seven = options.find(isSevenOfHearts);
  if (seven) return { type: 'play', cardId: seven.id };

  // Sometimes make a "mistake": play any legal card, not the smartest one.
  if (Math.random() < AI_MISTAKE_CHANCE) {
    const pick = options[Math.floor(Math.random() * options.length)];
    const rest = hand.filter((c) => c.id !== pick.id);
    return { type: 'play', cardId: pick.id, suit: isJack(pick) ? bestSuitFor(rest.length ? rest : hand) : undefined };
  }

  // Prefer normal cards, getting rid of the most expensive ones first.
  // Jacks are kept as a last resort because they are so flexible.
  const normal = options.filter((c) => !isJack(c));
  if (normal.length > 0) {
    normal.sort((a, b) => cardPoints(b) - cardPoints(a));
    return { type: 'play', cardId: normal[0].id };
  }

  const jack = options[0];
  const rest = hand.filter((c) => c.id !== jack.id);
  return { type: 'play', cardId: jack.id, suit: bestSuitFor(rest.length ? rest : hand) };
}
