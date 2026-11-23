// historyService.js
// Saves and loads finished games (BONUS TASK).
// Uses Cloud Firestore when firebaseConfig.js is filled in;
// otherwise falls back to AsyncStorage on the device, so the app always works.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp, getApps } from 'firebase/app';
import {
  addDoc,
  collection,
  getDocs,
  initializeFirestore,
  getFirestore,
  limit,
  orderBy,
  query,
} from 'firebase/firestore';
import { firebaseConfig, isFirebaseConfigured } from './firebaseConfig';

const COLLECTION = 'gameHistory';
const LOCAL_KEY = '@502_game_history';

let db = null;
function getDb() {
  if (!isFirebaseConfigured) return null;
  if (db) return db;
  if (getApps().length === 0) {
    const app = initializeApp(firebaseConfig);
    // Long polling is more reliable than WebChannel streaming inside React Native.
    db = initializeFirestore(app, { experimentalForceLongPolling: true });
  } else {
    db = getFirestore();
  }
  return db;
}

export const storageMode = () => (isFirebaseConfigured ? 'Firebase Firestore' : 'Device storage');

// record: { playerName, result: 'win'|'lose', winnerName, rounds, yourScore, placement,
//           playerCount, scores: [{ name, total, eliminated }] }
export async function saveGameResult(record) {
  const entry = { ...record, playedAt: Date.now() };
  try {
    const database = getDb();
    if (database) {
      await addDoc(collection(database, COLLECTION), entry);
      return true;
    }
  } catch (e) {
    console.warn('Firestore save failed, saving locally instead:', e.message);
  }
  const list = await loadLocal();
  list.unshift({ id: String(entry.playedAt), ...entry });
  await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(list.slice(0, 100)));
  return true;
}

export async function loadGameHistory() {
  const database = getDb();
  if (database) {
    const q = query(collection(database, COLLECTION), orderBy('playedAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }
  return loadLocal();
}

export async function clearLocalHistory() {
  await AsyncStorage.removeItem(LOCAL_KEY);
}

async function loadLocal() {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
