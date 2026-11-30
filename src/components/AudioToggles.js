// AudioToggles.js
// Two small buttons: one mutes the background music, one mutes the sound effects.
// A struck-through label means that sound is off.

import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { isMuted, subscribeMuted, toggleMuted } from '../services/musicService';
import { isSfxMuted, subscribeSfxMuted, toggleSfxMuted } from '../services/soundService';
import GameButton from './GameButton';

// Keeps a component in step with a mute setting held in a service.
function useMuted(read, subscribe) {
  const [muted, setMuted] = useState(read());
  useEffect(() => {
    setMuted(read()); // pick up the saved setting if it loaded after we mounted
    return subscribe(setMuted);
  }, [read, subscribe]);
  return muted;
}

export default function AudioToggles({ style }) {
  const musicOff = useMuted(isMuted, subscribeMuted);
  const sfxOff = useMuted(isSfxMuted, subscribeSfxMuted);

  return (
    <View style={[styles.row, style]}>
      <GameButton title="MUSIC" small struck={musicOff} variant={musicOff ? 'ghost' : 'secondary'} onPress={toggleMuted} />
      <GameButton title="SFX" small struck={sfxOff} variant={sfxOff ? 'ghost' : 'secondary'} onPress={toggleSfxMuted} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
});
