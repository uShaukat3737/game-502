// App.js
// Root component: loads the pixel fonts, then sets up safe-area handling,
// the status bar and navigation.

import React, { useEffect } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, PressStart2P_400Regular } from '@expo-google-fonts/press-start-2p';
import { VT323_400Regular } from '@expo-google-fonts/vt323';
import AppNavigator from './src/AppNavigator';
import { initMusic } from './src/services/musicService';
import { initSounds } from './src/services/soundService';
import { colors } from './src/theme';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ PressStart2P_400Regular, VT323_400Regular });

  // Start the looping background music and load the sound effects.
  useEffect(() => {
    initMusic();
    initSounds();
  }, []);

  // Wait for the fonts (show the navy background meanwhile). If loading fails
  // we still start the app, using the system font.
  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AppNavigator />
    </SafeAreaProvider>
  );
}
