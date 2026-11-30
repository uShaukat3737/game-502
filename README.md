# 502 – Card Game (React Native / Expo)

A mobile version of **502**, one of the games on https://502-game.vercel.app/.
You play against 1–5 computer opponents. The rules match the original game,
with our own UI (neon "Retro Arcade" theme) and animations built with **react-native-reanimated**.

## Run it

```bash
npm install
npx expo start      # scan the QR code with Expo Go (Android/iOS), or press "a" for an Android emulator
```

Built with Expo SDK 58, React Native 0.88 and React 19.

## Game rules implemented

| Rule | Where in code |
|---|---|
| 52 cards, 7 each, 2–6 players | `createDeck`, `startRound` |
| First face-up card can't be 2, J, any A or 7♥ (it goes to the bottom; turn up the next card) | `isInvalidStartCard`, `startRound` |
| Round 1: first player at the table starts. Later rounds: the player with the fewest points last round starts | `createGame`, `nextRoundStarter` |
| Play a card matching suit or value, or draw 1 (a drawn card can't be played that turn) | `canPlayCard`, `drawOrAccept` |
| **2** → next player draws 2; another 2 stacks (+2, +4, +6, +8) | `playCard` |
| **A♠** → next player draws 5; any other Ace passes it on (it stays at 5) | `playCard` |
| **8** → next player is skipped; an 8 passes the skip on | `playCard` |
| **J** → wild, names a suit the next player must follow | `playCard`, `SuitPicker` |
| **7♥** → wild, ends the round at once; the player who played it wins the round | `playCard` |
| A Jack or 7♥ cannot cancel a pending penalty | `canPlayCard` |
| Empty draw pile → discard pile (except the top card) is reshuffled | `drawCards` |
| Scoring: 7♥/A♠ 100 · 2/8/J 30 · other Aces 20 · 10/Q/K 10 · others 5; an empty-hand winner scores 0, while a 7♥ winner scores their remaining hand | `cardPoints`, `endRound` |
| Going out on a 2 or A♠ forces the next player to draw the penalty before the round is scored | `playCard`, `drawOrAccept` |
| 502+ points eliminates a player. The last player under 502 wins (if everyone crosses 502, the lowest total wins) | `endRound` |

## Project structure

```
App.js                       Root: safe-area provider, status bar, navigation
index.js                     Expo entry point (registers App)
app.json                     Expo config (name, icon, dark UI)
src/
  AppNavigator.js            Stack navigator: Home, Game, History
  theme.js                   Colours, radius, font sizes
  game/
    deck.js                  Cards, shuffle, special-card checks, card point values
    engine.js                All game rules as pure functions (state in, new state out)
    ai.js                    Computer player strategy (uses only legal moves)
  components/
    PlayingCard.js           Card face/back; playable cards spring up (reanimated)
    GameButton.js            Button with spring press animation
    OpponentSeat.js          Opponent avatar, card count and score; pulses on their turn
    SuitPicker.js            Pop-up for choosing a suit after a Jack
    RoundResultModal.js      Round and final scoreboard: Next round / Play again / Menu
  screens/
    HomeScreen.js            Name, number of opponents, start game, history
    GameScreen.js            The table: state, AI turns, your moves, restart, saving results
    HistoryScreen.js         BONUS: past games list with win/loss stats
  services/
    firebaseConfig.js        Reads Firebase keys from .env (see "Firebase" section below)
    historyService.js        Save/load history (Firestore, or device storage as a fallback)
```

## How it works

- **State.** `GameScreen` keeps one `game` object in `useState`. Each move calls an engine
  function (`playCard`, `drawOrAccept`, `continueToNextRound`) that returns a new object,
  and React re-renders.
- **Computer turns.** A `useEffect` watches `game`. When it is a computer player's turn,
  it waits 0.9 s, asks `chooseAiMove` for a move and applies it.
- **Restart / replay.** The ↻ Restart button (with a confirmation), plus "Play again" on the final scoreboard.
- **Animations (react-native-reanimated).**
  - Shared values with `withSpring`/`withTiming`/`withRepeat` drive the card lift, button squash,
    the opponent pulse, the swaying menu cards and the shake when you tap an unplayable card.
  - Layout animations (`ZoomIn`, `FadeInUp`, `FadeInDown`, `FadeInRight`, `LinearTransition`)
    animate the discard pile, dealt cards, the scoreboard and the history list.

## Firebase (bonus): score history

1. Create a project at https://console.firebase.google.com → add a **Web app** → copy the config.
2. In the Firebase console, open **Firestore Database → Create database** (test mode is fine
   for a demo), and set its rules to allow access to the `gameHistory` collection.
3. Copy `.env.example` to a new file named `.env` in the project root, and fill in the real
   values from step 1. `.env` is git-ignored — it is never committed, so each developer
   (Qazi and Usman) keeps their own local copy. Share the values with each other directly
   (not through the repo).
4. Restart the dev server with the cache cleared so the new env vars are picked up:
   `npx expo start -c`.
5. Finished games are saved to the `gameHistory` collection. The History screen reads them,
   newest first, and shows "Source: Firebase Firestore".

Until `.env` is filled in, `src/services/firebaseConfig.js` falls back to placeholder values
and the app saves history on the device (AsyncStorage) instead, so it always runs without errors.
