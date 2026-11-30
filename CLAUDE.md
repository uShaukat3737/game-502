# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project

University assignment: a mobile version of the **502** card game from https://502-game.vercel.app/
(the rules are at https://502-game.vercel.app/rules), built with React Native / Expo.
You play against 1–5 computer opponents on one device.

Assignment constraints. Do not break these.
- **Same rules as the original.** The rules in `src/game/engine.js` must match the website's rules exactly.
  Don't "improve" or simplify them.
- **Original UI.** Keep our own look (the neon "Retro Arcade" theme in `src/theme.js`, based on the reference images in `assets/`). Don't copy the original site's design.
- **Forbidden features.** Do not add voice, chat, or a game guide or tutorial.
- **Required.** A restart/replay option, correct game-over handling, and the app must run without errors.
- **Bonus.** Score history in Firebase (Firestore). It is already implemented and falls back to AsyncStorage.
- **Keep code explainable.** The student must explain every file in a viva, so prefer simple, commented
  JavaScript over clever abstractions. No TypeScript, no state libraries.

## Commands

```bash
npm install
npx expo start                         # dev server; scan the QR code with Expo Go
npx expo install <pkg>                 # ALWAYS use this to add packages (SDK-compatible versions)
npx expo-doctor                        # dependency/config check; should pass 20/20
npx expo export --platform android     # quick compile check for the whole bundle
```

There is no test suite. To check rule changes, simulate AI-only games against the engine
(copy `src/game/*.js` to `.mjs` with fixed import paths and loop `chooseAiMove` → `playCard`/`drawOrAccept`).
Assert that the total card count stays at 52 and that every game ends with exactly one non-eliminated winner.

## Stack

- Expo SDK 58, React Native 0.88, React 19. Plain JavaScript.
- Navigation: `@react-navigation/native` + `native-stack` (not Expo Router). The screens are `Home`, `Game` and `History`.
- Animations: `react-native-reanimated` 4 + `react-native-worklets`. `babel-preset-expo` adds the worklets
  plugin automatically, so there is no `babel.config.js`.
- Storage: `firebase` (Firestore) and `@react-native-async-storage/async-storage`.
- `app.json` has no `splash` key, because SDK 58's schema rejects it.

## Architecture

```
App.js                     SafeAreaProvider + StatusBar + AppNavigator
src/AppNavigator.js        Stack navigator
src/theme.js               colours / radius / font sizes: use these, don't hard-code colours
src/game/deck.js           cards, shuffle, special-card predicates, cardPoints()
src/game/engine.js         ALL rules, as pure functions (state in → new state out, never mutate)
src/game/ai.js             chooseAiMove(): returns {type:'play', cardId, suit?} or {type:'draw'}
src/components/            PlayingCard, GameButton, OpponentSeat, SuitPicker, RoundResultModal,
                           ArcadeBackground (grid backdrop), NeonPanel (glowing box), ScoreBar (score vs 502)
src/screens/               HomeScreen, GameScreen, HistoryScreen
src/services/              firebaseConfig.js (placeholder keys), historyService.js,
                           musicService.js (looping music), soundService.js (sound effects)
tools/generateSounds.js    builds every sound into assets/sounds/*.wav (node tools/generateSounds.js)
```
Sounds are generated, not downloaded, so there are no licence issues. Music and effects have separate
mute toggles (`AudioToggles`), both remembered in AsyncStorage. `GameScreen` picks the sound for each move by
comparing the new game state with the previous one, so the engine stays free of audio code.

Key rules for the code:
- **The engine has no React or UI imports.** Every move function first clones the state (`clone()`), then
  returns the new state. If a move is illegal or it is not that player's turn, it returns the
  original state unchanged.
- **Game state shape:**
  - `players[]`, each with `hand`, `total`, `lastRoundPoints` and `eliminated`
  - `drawPile`, `discardPile` (the last item is the top card), `current`, `activeSuit`
  - `pending`, which is `{type:'draw2'|'ace', amount}` (optionally with `roundWinner` when a final 2 or A♠ must be drawn), `{type:'skip'}` or `null`
  - `phase`, which is `'playing'`, `'roundOver'` or `'gameOver'`
  - `round`, `roundWinner`, `gameWinner`, `log`, `lastAction`
- **`GameScreen` owns the game state** through `useState`:
  - The human is always player index 0.
  - Computer turns run in a `useEffect` on `game`, with a 900 ms delay.
  - A Jack opens `SuitPicker` before `playCard` is called.
- **History is saved once per game** (guarded by `savedRef`): when the game ends, or when the human is
  eliminated. After elimination the human can watch the computer players finish.
- **Firebase is used only when `isFirebaseConfigured`**, meaning the API key no longer starts with `YOUR_`.
  Otherwise history is stored in AsyncStorage under `@502_game_history`. Firestore collection: `gameHistory`.

## 502 rules (source of truth for engine.js)

- **Deal:** 52 cards, 7 each, 2–6 players. If the first face-up card is a 2, a J, any A or the 7♥,
  put it at the bottom of the deck and turn up the next card.
- **Who starts:** in round 1, player 0. In later rounds, the active player with the fewest points last round.
- **Your turn:** play a card matching the suit or value, or draw 1. A drawn card can't be played that turn.
  Play always goes the same direction.
- **2:** the next player draws 2. Another 2 stacks the penalty (+2 each time).
- **A♠:** the next player draws 5. Any other Ace passes the penalty on; it stays at 5.
- **8:** the next player is skipped. They can pass the skip to the player after them by playing an 8.
- **J:** wild, and names a suit that must be followed. A J or the 7♥ can also answer it.
- **7♥:** wild, ends the round immediately, and the player who played it wins the round —
  but unlike winning by emptying your hand, any cards still in the winner's own hand are
  scored against them too.
- **Pending penalties:** only the matching card type can answer one. A J or the 7♥ can't cancel it.
- **Going out on a penalty:** if a player's last card is a 2 or A♠, the next player must draw the penalty without answering; then the round is scored.
- **Empty draw pile:** reshuffle the discard pile, except its top card, into a new draw pile.
- **Points for cards left in hand:**

  | Cards | Points |
  |---|---|
  | 7♥, A♠ | 100 |
  | 2, 8, J | 30 |
  | other Aces | 20 |
  | 10, Q, K | 10 |
  | all others | 5 |

  The round winner scores 0, except when they won by playing 7♥: then their own
  remaining hand is scored too, using this same table.
- **Elimination:** a total of 502 or more eliminates a player. The round winner is never eliminated that round.
  The last player under 502 wins; if everyone crosses 502, the lowest total wins.

## Conventions

- Every file starts with a short comment saying what it does. Keep it that way, because it helps in the viva.
- Use `react-native-reanimated` for any new animation; don't use the old `Animated` API.
- Use `SafeAreaView` from `react-native-safe-area-context`.
- Commit or push only when asked.
