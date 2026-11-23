// deck.js
// Everything about the cards themselves: building a 52-card deck,
// shuffling it, and how many penalty points each card is worth.

export const SUITS = ['S', 'H', 'D', 'C']; // Spades, Hearts, Diamonds, Clubs
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const SUIT_SYMBOL = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const SUIT_NAME = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' };
export const isRedSuit = (suit) => suit === 'H' || suit === 'D';

// A card is a small plain object, e.g. { id: '7H', rank: '7', suit: 'H' }
export function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: rank + suit, rank, suit });
    }
  }
  return deck;
}

// Fisher–Yates shuffle. Returns a NEW array (does not mutate the input).
export function shuffle(cards) {
  const a = [...cards];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Helpers to recognise the special cards of 502.
export const isSevenOfHearts = (c) => c.rank === '7' && c.suit === 'H';
export const isAceOfSpades = (c) => c.rank === 'A' && c.suit === 'S';
export const isJack = (c) => c.rank === 'J';
export const isWild = (c) => isJack(c) || isSevenOfHearts(c);

// Cards that cannot be the first face-up card of a round.
// (2, Jack, any Ace, or the 7 of Hearts go back into the deck.)
export const isInvalidStartCard = (c) =>
  c.rank === '2' || c.rank === 'J' || c.rank === 'A' || isSevenOfHearts(c);

// Points a card is worth if it is still in your hand when the round ends.
export function cardPoints(card) {
  if (isSevenOfHearts(card) || isAceOfSpades(card)) return 100;
  if (card.rank === '2' || card.rank === '8' || card.rank === 'J') return 30;
  if (card.rank === 'A') return 20; // A♥, A♦, A♣
  if (card.rank === '10' || card.rank === 'Q' || card.rank === 'K') return 10;
  return 5; // 3, 4, 5, 6, 9 and the other 7s
}

export const handPoints = (hand) => hand.reduce((sum, c) => sum + cardPoints(c), 0);
