// HistoryScreen.js
// BONUS: lists past games (from Firebase Firestore, or device storage as a fallback)
// with the result, rounds played and everyone's final score.

import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { loadGameHistory, storageMode } from '../services/historyService';
import ArcadeBackground from '../components/ArcadeBackground';
import GameButton from '../components/GameButton';
import { boxGlow, colors, fonts, radius, textGlow } from '../theme';

function formatDate(ms) {
  const d = new Date(ms);
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function HistoryItem({ item, index }) {
  const win = item.result === 'win';
  const accent = win ? colors.success : colors.danger;
  return (
    <Animated.View entering={FadeInRight.delay(Math.min(index, 10) * 60)} style={[styles.card, { borderColor: accent }]}>
      <View style={styles.cardTop}>
        <View style={[styles.badge, { backgroundColor: accent }]}>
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
    <ArcadeBackground>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <GameButton title="< BACK" small variant="ghost" onPress={() => navigation.goBack()} />
          <Text style={styles.title}>HIGH SCORES</Text>
          <View style={{ width: 70 }} />
        </View>
        <Text style={styles.source}>Source: {storageMode()}</Text>

        <View style={styles.stats}>
          <Stat label="GAMES" value={items.length} color={colors.primary} />
          <Stat label="WINS" value={wins} color={colors.success} />
          <Stat label="LOSSES" value={items.length - wins} color={colors.danger} />
        </View>

        {loading && items.length === 0 ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : error ? (
          <Text style={styles.empty}>! {error}</Text>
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
    </ArcadeBackground>
  );
}

function Stat({ label, value, color = colors.text }) {
  return (
    <View style={[styles.stat, { borderColor: color }, boxGlow(color, 5)]}>
      <Text style={[styles.statValue, { color }, textGlow(color, 8)]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  title: { color: colors.primary, fontFamily: fonts.pixel, fontSize: 14, ...textGlow(colors.primary, 8) },
  source: { color: colors.textDim, fontFamily: fonts.body, textAlign: 'center', fontSize: 18, marginTop: 8 },
  stats: { flexDirection: 'row', margin: 16, gap: 10 },
  stat: {
    flex: 1,
    backgroundColor: colors.bgAlt,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 2,
  },
  statValue: { fontFamily: fonts.pixel, fontSize: 20 },
  statLabel: { color: colors.textDim, fontFamily: fonts.pixel, fontSize: 7, marginTop: 8 },
  card: {
    backgroundColor: colors.bgAlt,
    borderRadius: radius.md,
    borderWidth: 2,
    padding: 14,
    marginBottom: 10,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.sm },
  badgeText: { color: '#04101F', fontFamily: fonts.pixel, fontSize: 9 },
  date: { color: colors.textDim, fontFamily: fonts.body, fontSize: 18 },
  main: { color: colors.text, fontFamily: fonts.body, fontSize: 26, marginTop: 8 },
  sub: { color: colors.textDim, fontFamily: fonts.body, fontSize: 18, marginTop: 2 },
  scores: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  scoreChip: {
    color: colors.text,
    fontFamily: fonts.body,
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: radius.sm,
    marginRight: 6,
    marginTop: 4,
    fontSize: 18,
    overflow: 'hidden',
  },
  empty: { color: colors.textDim, fontFamily: fonts.body, fontSize: 22, textAlign: 'center', marginTop: 40, paddingHorizontal: 20 },
});
