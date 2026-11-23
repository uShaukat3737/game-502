// HistoryScreen.js
// BONUS: lists past games (from Firebase Firestore, or device storage as a fallback)
// with the result, rounds played and everyone's final score.

import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { loadGameHistory, storageMode } from '../services/historyService';
import GameButton from '../components/GameButton';
import { colors, radius } from '../theme';

function formatDate(ms) {
  const d = new Date(ms);
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function HistoryItem({ item, index }) {
  const win = item.result === 'win';
  return (
    <Animated.View entering={FadeInRight.delay(Math.min(index, 10) * 60)} style={styles.card}>
      <View style={styles.cardTop}>
        <View style={[styles.badge, { backgroundColor: win ? colors.success : colors.danger }]}>
          <Text style={styles.badgeText}>{win ? 'WIN' : 'LOSS'}</Text>
        </View>
        <Text style={styles.date}>{formatDate(item.playedAt)}</Text>
      </View>
      <Text style={styles.main}>
        {item.playerName} · {item.yourScore} pts
      </Text>
      <Text style={styles.sub}>
        {item.rounds} round{item.rounds === 1 ? '' : 's'} · {item.playerCount} players
        {item.winnerName ? ` · Winner: ${item.winnerName}` : ' · You were eliminated'}
      </Text>
      <View style={styles.scores}>
        {(item.scores || []).map((s) => (
          <Text key={s.name} style={[styles.scoreChip, s.eliminated && { color: colors.danger }]}>
            {s.name}: {s.total}
          </Text>
        ))}
      </View>
    </Animated.View>
  );
}

export default function HistoryScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await loadGameHistory());
    } catch (e) {
      setError(e.message || 'Could not load history');
    } finally {
      setLoading(false);
    }
  }, []);

  // Reload every time the screen is opened.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const wins = items.filter((i) => i.result === 'win').length;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <GameButton title="← Back" small variant="ghost" onPress={() => navigation.goBack()} />
        <Text style={styles.title}>Score History</Text>
        <View style={{ width: 70 }} />
      </View>
      <Text style={styles.source}>Source: {storageMode()}</Text>

      <View style={styles.stats}>
        <Stat label="Games" value={items.length} />
        <Stat label="Wins" value={wins} color={colors.success} />
        <Stat label="Losses" value={items.length - wins} color={colors.danger} />
      </View>

      {loading && items.length === 0 ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : error ? (
        <Text style={styles.empty}>⚠ {error}</Text>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => String(i.id)}
          renderItem={({ item, index }) => <HistoryItem item={item} index={index} />}
          contentContainerStyle={{ padding: 16, paddingTop: 4 }}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.primary} />}
          ListEmptyComponent={<Text style={styles.empty}>No games yet. Finish a game to see it here!</Text>}
        />
      )}
    </SafeAreaView>
  );
}

function Stat({ label, value, color = colors.text }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  title: { color: colors.text, fontSize: 20, fontWeight: '900' },
  source: { color: colors.textDim, textAlign: 'center', fontSize: 12, marginTop: 6 },
  stats: { flexDirection: 'row', margin: 16, gap: 10 },
  stat: {
    flex: 1,
    backgroundColor: colors.bgAlt,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: { fontSize: 24, fontWeight: '900' },
  statLabel: { color: colors.textDim, fontSize: 12, fontWeight: '700' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill },
  badgeText: { color: '#0E1424', fontWeight: '900', fontSize: 12 },
  date: { color: colors.textDim, fontSize: 12 },
  main: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 8 },
  sub: { color: colors.textDim, marginTop: 2 },
  scores: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  scoreChip: {
    color: colors.text,
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    marginRight: 6,
    marginTop: 4,
    fontSize: 12,
    overflow: 'hidden',
  },
  empty: { color: colors.textDim, textAlign: 'center', marginTop: 40, paddingHorizontal: 20 },
});
