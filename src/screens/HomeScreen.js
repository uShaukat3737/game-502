// HomeScreen.js
// Main menu: enter your name, choose how many computer opponents (1-5),
// start a game, or open the score history.

import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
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
import ArcadeBackground from '../components/ArcadeBackground';
import GameButton from '../components/GameButton';
import AudioToggles from '../components/AudioToggles';
import NeonPanel from '../components/NeonPanel';
import { CardFace } from '../components/PlayingCard';
import { boxGlow, colors, fonts, radius, textGlow } from '../theme';

const NAME_KEY = '@502_player_name';

// A fanned set of decorative cards (K of hearts, Q of spades, J of diamonds)
// that gently sways on the menu.
function CardFan() {
  const sway = useSharedValue(0);
  useEffect(() => {
    sway.value = withRepeat(
      withSequence(withTiming(1, { duration: 3000 }), withTiming(-1, { duration: 3000 })),
      -1,
      true
    );
  }, [sway]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${sway.value * 1.5}deg` }] }));
  const cards = [
    { id: 'KH', rank: 'K', suit: 'H' },
    { id: 'QS', rank: 'Q', suit: 'S' },
    { id: 'JD', rank: 'J', suit: 'D' },
  ];
  return (
    <Animated.View style={[styles.fan, style]}>
      {cards.map((c, i) => (
        <View
          key={c.id}
          style={{
            position: 'absolute',
            transform: [{ rotate: `${(i - 1) * 16}deg` }, { translateX: (i - 1) * 40 }],
          }}
        >
          <CardFace card={c} size={1.1} />
        </View>
      ))}
    </Animated.View>
  );
}

// Text that blinks on and off like an arcade "INSERT COIN" prompt.
function BlinkText({ children, style }) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.value = withRepeat(withSequence(withTiming(0.5, { duration: 1200 }), withTiming(1, { duration: 1200 })), -1, true);
  }, [opacity]);
  const anim = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.Text style={[style, anim]}>{children}</Animated.Text>;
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
    <ArcadeBackground>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            <View style={styles.musicRow}>
              <AudioToggles />
            </View>
            <Animated.View entering={FadeInDown.duration(700)} style={styles.header}>
              <CardFan />
              <Text style={styles.title}>502</Text>
              <Text style={styles.titleSub}>CARD GAME</Text>
              <Text style={styles.subtitle}>RETRO ARCADE EDITION</Text>
            </Animated.View>

            <Animated.View entering={FadeInUp.delay(250).duration(600)}>
              <NeonPanel title="PLAYER 1">
                <Text style={styles.label}>YOUR NAME</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Player"
                  placeholderTextColor={colors.textDim}
                  style={styles.input}
                  maxLength={14}
                />

                <Text style={styles.label}>COMPUTER OPPONENTS</Text>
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

                <BlinkText style={styles.blink}>INSERT COIN</BlinkText>
                <GameButton title="START GAME" onPress={start} />
                <GameButton
                  title="SCORE HISTORY"
                  variant="secondary"
                  onPress={() => navigation.navigate('History')}
                  style={{ marginTop: 10 }}
                />
              </NeonPanel>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ArcadeBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flexGrow: 1, justifyContent: 'center', padding: 22 },
  musicRow: { alignItems: 'flex-end', marginBottom: 10 },
  header: { alignItems: 'center', marginBottom: 22 },
  fan: { height: 140, width: 240, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  title: {
    fontFamily: fonts.pixel,
    fontSize: 56,
    color: colors.primary,
    letterSpacing: 4,
    ...textGlow(colors.accent, 18),
  },
  titleSub: { fontFamily: fonts.pixel, fontSize: 18, color: colors.accent, marginTop: 10, ...textGlow(colors.accent, 10) },
  subtitle: { fontFamily: fonts.body, fontSize: 26, color: colors.teal, marginTop: 8, letterSpacing: 2 },
  label: { color: colors.textDim, fontFamily: fonts.pixel, fontSize: 8, marginBottom: 8, marginTop: 6 },
  input: {
    backgroundColor: colors.bg,
    color: colors.text,
    fontFamily: fonts.body,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 24,
    marginBottom: 10,
  },
  segment: { flexDirection: 'row', gap: 6 },
  segBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    alignItems: 'center',
  },
  segActive: { borderColor: colors.primary, backgroundColor: colors.primary, ...boxGlow(colors.primary, 8) },
  segText: { color: colors.text, fontFamily: fonts.pixel, fontSize: 14 },
  segTextActive: { color: '#04101F' },
  hint: { color: colors.textDim, fontFamily: fonts.body, fontSize: 18, marginTop: 8, textAlign: 'center' },
  blink: {
    color: colors.warning,
    fontFamily: fonts.pixel,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 14,
    marginBottom: 10,
    ...textGlow(colors.warning, 8),
  },
});
