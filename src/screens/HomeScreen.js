// HomeScreen.js
// Main menu: enter your name, choose how many computer opponents (1–5),
// start a game, or open the score history.

import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, {
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import GameButton from '../components/GameButton';
import { CardFace } from '../components/PlayingCard';
import { colors, radius } from '../theme';

const NAME_KEY = '@502_player_name';

// A fanned set of decorative cards that gently sways on the menu.
function CardFan() {
  const sway = useSharedValue(0);
  useEffect(() => {
    sway.value = withRepeat(
      withSequence(withTiming(1, { duration: 1600 }), withTiming(-1, { duration: 1600 })),
      -1,
      true
    );
  }, [sway]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${sway.value * 4}deg` }] }));
  const cards = [
    { id: 'JS', rank: 'J', suit: 'S' },
    { id: '7H', rank: '7', suit: 'H' },
    { id: 'AS', rank: 'A', suit: 'S' },
  ];
  return (
    <Animated.View style={[styles.fan, style]}>
      {cards.map((c, i) => (
        <View
          key={c.id}
          style={{
            position: 'absolute',
            transform: [{ rotate: `${(i - 1) * 16}deg` }, { translateX: (i - 1) * 34 }],
          }}
        >
          <CardFace card={c} size={1.15} />
        </View>
      ))}
    </Animated.View>
  );
}

export default function HomeScreen({ navigation }) {
  const [name, setName] = useState('');
  const [opponents, setOpponents] = useState(3);

  useEffect(() => {
    AsyncStorage.getItem(NAME_KEY).then((n) => n && setName(n)).catch(() => {});
  }, []);

  const start = () => {
    const playerName = name.trim() || 'Player';
    AsyncStorage.setItem(NAME_KEY, playerName).catch(() => {});
    navigation.navigate('Game', { playerName, opponents });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Animated.View entering={FadeInDown.duration(700)} style={styles.header}>
          <CardFan />
          <Text style={styles.title}>502</Text>
          <Text style={styles.subtitle}>Shed your cards · Stay under 502</Text>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(250).duration(600)} style={styles.panel}>
          <Text style={styles.label}>Your name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Player"
            placeholderTextColor={colors.textDim}
            style={styles.input}
            maxLength={14}
          />

          <Text style={styles.label}>Computer opponents</Text>
          <View style={styles.segment}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                onPress={() => setOpponents(n)}
                style={[styles.segBtn, opponents === n && styles.segActive]}
              >
                <Text style={[styles.segText, opponents === n && styles.segTextActive]}>{n}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.hint}>{opponents + 1} players at the table</Text>

          <GameButton title="Start game" onPress={start} style={{ marginTop: 18 }} />
          <GameButton
            title="Score history"
            variant="ghost"
            onPress={() => navigation.navigate('History')}
            style={{ marginTop: 10 }}
          />
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, justifyContent: 'center', padding: 22 },
  header: { alignItems: 'center', marginBottom: 26 },
  fan: { height: 120, width: 200, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  title: {
    fontSize: 72,
    fontWeight: '900',
    color: colors.primary,
    letterSpacing: 4,
    textShadowColor: 'rgba(255,138,61,0.45)',
    textShadowRadius: 18,
  },
  subtitle: { color: colors.textDim, fontSize: 15, marginTop: -4 },
  panel: {
    backgroundColor: colors.bgAlt,
    borderRadius: radius.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: { color: colors.textDim, fontWeight: '700', marginBottom: 8, marginTop: 6 },
  input: {
    backgroundColor: colors.surface,
    color: colors.text,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 10,
  },
  segment: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.md, padding: 4 },
  segBtn: { flex: 1, paddingVertical: 10, borderRadius: radius.sm, alignItems: 'center' },
  segActive: { backgroundColor: colors.accent },
  segText: { color: colors.text, fontWeight: '800', fontSize: 16 },
  segTextActive: { color: '#0E1424' },
  hint: { color: colors.textDim, fontSize: 12, marginTop: 6, textAlign: 'center' },
});
