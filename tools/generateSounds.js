// generateSounds.js
// Builds every sound in the game from scratch (no downloads, no copyright issues):
// retro 8-bit sound effects and a looping chiptune background track.
// Run it with:  node tools/generateSounds.js
// It writes small 16-bit mono WAV files into assets/sounds/.
//
// How it works: a sound is just an array of numbers between -1 and 1 (one per
// sample). We fill the array with simple waveforms (square, triangle, saw, sine,
// noise), shape each note with a fading "envelope", then save it as a WAV file.

const fs = require('fs');
const path = require('path');

const RATE = 22050; // samples per second
const OUT_DIR = path.join(__dirname, '..', 'assets', 'sounds');

// ---- Helpers ---------------------------------------------------------------

// Note name -> frequency in Hz, e.g. note('A4') = 440.
const NOTE_INDEX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function note(name) {
  const [, letter, accidental, octave] = /^([A-G])([#b]?)(\d)$/.exec(name);
  const semitones = NOTE_INDEX[letter] + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0);
  return midiToHz((Number(octave) + 1) * 12 + semitones);
}
const midiToHz = (midi) => 440 * 2 ** ((midi - 69) / 12);

const makeBuffer = (seconds) => new Float32Array(Math.round(seconds * RATE));

// One sample of a waveform. `phase` goes from 0 to 1 over one cycle.
function waveSample(type, phase, duty) {
  switch (type) {
    case 'square':
      return phase < duty ? 1 : -1;
    case 'triangle':
      return 4 * Math.abs(phase - 0.5) - 1;
    case 'saw':
      return 2 * phase - 1;
    case 'sine':
      return Math.sin(2 * Math.PI * phase);
    default: // 'noise'
      return Math.random() * 2 - 1;
  }
}

// Adds one note to a buffer. The pitch can slide from f0 to f1 over the note.
// env 'pluck' fades out steadily; env 'hold' stays loud, then fades at the end.
function tone(buf, { start, dur, f0, f1 = f0, type = 'square', vol = 0.5, duty = 0.5, env = 'pluck' }) {
  const first = Math.round(start * RATE);
  const count = Math.round(dur * RATE);
  const attack = 0.004 * RATE; // tiny fade-in avoids clicks
  let phase = 0;
  let lastNoise = 0;
  for (let i = 0; i < count; i++) {
    const t = i / count;
    phase = (phase + (f0 + (f1 - f0) * t) / RATE) % 1;
    const fade = env === 'hold' ? (t < 0.8 ? 1 : (1 - t) / 0.2) : 1 - t;
    let s = waveSample(type === 'hat' ? 'noise' : type, phase, duty);
    if (type === 'hat') {
      // crude high-pass: keep only the quick changes in the noise, so it sounds "tss"
      const raw = s;
      s = raw - lastNoise;
      lastNoise = raw;
    }
    // modulo makes notes that run past the end wrap round, so loops stay seamless
    const index = (first + i) % buf.length;
    buf[index] += s * vol * Math.min(1, i / attack) * fade;
  }
}

// Scales the whole buffer so its loudest sample equals `peak`.
function normalise(buf, peak) {
  let max = 0;
  for (const s of buf) max = Math.max(max, Math.abs(s));
  if (max === 0) return;
  for (let i = 0; i < buf.length; i++) buf[i] = (buf[i] / max) * peak;
}

// Saves the buffer as a 16-bit mono WAV file.
function writeWav(name, buf) {
  const dataSize = buf.length * 2;
  const wav = Buffer.alloc(44 + dataSize);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + dataSize, 4);
  wav.write('WAVE', 8);
  wav.write('fmt ', 12);
  wav.writeUInt32LE(16, 16); // size of the fmt block
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // mono
  wav.writeUInt32LE(RATE, 24);
  wav.writeUInt32LE(RATE * 2, 28); // bytes per second
  wav.writeUInt16LE(2, 32); // bytes per sample frame
  wav.writeUInt16LE(16, 34); // bits per sample
  wav.write('data', 36);
  wav.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < buf.length; i++) {
    wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[i])) * 32767), 44 + i * 2);
  }
  fs.writeFileSync(path.join(OUT_DIR, `${name}.wav`), wav);
  console.log(`${name}.wav  ${(wav.length / 1024).toFixed(0)} KB`);
}

// Plays a list of [noteName, length] one after the other. Handy for jingles.
function melody(buf, notes, options = {}) {
  let start = options.start || 0;
  for (const [name, dur] of notes) {
    tone(buf, { start, dur, f0: note(name), type: 'square', duty: 0.25, vol: 0.45, env: 'hold', ...options.tone });
    start += dur;
  }
}

// ---- Sound effects -----------------------------------------------------------

const effects = {
  // Menu / button tap.
  click(b) {
    tone(b, { start: 0, dur: 0.05, f0: 1200, f1: 800, vol: 0.5 });
  },
  // A card slapped down: a burst of noise plus a quick falling blip.
  cardPlay(b) {
    tone(b, { start: 0, dur: 0.035, f0: 0, type: 'noise', vol: 0.5 });
    tone(b, { start: 0, dur: 0.1, f0: 520, f1: 260, vol: 0.35 });
  },
  // Card drawn: two rising soft blips.
  cardDraw(b) {
    tone(b, { start: 0, dur: 0.03, f0: 0, type: 'noise', vol: 0.25 });
    tone(b, { start: 0, dur: 0.08, f0: 330, f1: 440, type: 'triangle', vol: 0.5 });
    tone(b, { start: 0.07, dur: 0.08, f0: 440, f1: 587, type: 'triangle', vol: 0.5 });
  },
  // Tapped a card you can't play: low double buzz.
  invalid(b) {
    tone(b, { start: 0, dur: 0.09, f0: 160, vol: 0.5 });
    tone(b, { start: 0.11, dur: 0.13, f0: 130, vol: 0.5 });
  },
  // +2 or A-spade penalty: a long falling sweep.
  penalty(b) {
    tone(b, { start: 0, dur: 0.45, f0: 700, f1: 90, type: 'saw', vol: 0.5 });
    tone(b, { start: 0, dur: 0.45, f0: 120, f1: 60, vol: 0.25 });
  },
  // An 8 (skip): three short falling "stop" beeps.
  skip(b) {
    tone(b, { start: 0, dur: 0.08, f0: 700, vol: 0.45 });
    tone(b, { start: 0.1, dur: 0.08, f0: 520, vol: 0.45 });
    tone(b, { start: 0.2, dur: 0.16, f0: 340, vol: 0.45 });
  },
  // Jack or 7 of hearts (wild): a quick sparkly rising arpeggio.
  wild(b) {
    melody(b, [['C5', 0.06], ['E5', 0.06], ['G5', 0.06], ['C6', 0.06], ['E6', 0.06]], { tone: { env: 'pluck' } });
    tone(b, { start: 0.3, dur: 0.2, f0: note('C6'), f1: note('G6'), type: 'triangle', vol: 0.4 });
  },
  // You won the round: short happy fanfare.
  roundWin(b) {
    melody(b, [['C5', 0.1], ['E5', 0.1], ['G5', 0.1], ['C6', 0.35]]);
    tone(b, { start: 0.3, dur: 0.35, f0: note('E6'), type: 'square', duty: 0.25, vol: 0.25, env: 'hold' });
  },
  // Someone else won the round: gentle falling notes.
  roundLose(b) {
    melody(b, [['G4', 0.14], ['E4', 0.14], ['C4', 0.14], ['G3', 0.32]], { tone: { type: 'triangle', vol: 0.6 } });
  },
  // You won the whole game: longer fanfare with a bass note underneath.
  gameWin(b) {
    melody(b, [['C5', 0.12], ['E5', 0.12], ['G5', 0.12], ['C6', 0.12], ['G5', 0.12], ['C6', 0.12], ['E6', 0.5]]);
    tone(b, { start: 0, dur: 1.2, f0: note('C3'), type: 'triangle', vol: 0.5, env: 'hold' });
    tone(b, { start: 0.72, dur: 0.5, f0: note('G5'), type: 'square', duty: 0.25, vol: 0.25, env: 'hold' });
  },
  // You lost / were knocked out: slow sad fall.
  gameOver(b) {
    melody(b, [['A4', 0.22], ['F4', 0.22], ['D4', 0.22]], { tone: { duty: 0.5 } });
    tone(b, { start: 0.66, dur: 0.6, f0: 220, f1: 90, type: 'saw', vol: 0.45 });
  },
};

// ---- Background music --------------------------------------------------------
// A fast, driving 16-bar loop in A minor at 160 BPM (Am, F, C, G, each for 2 bars, played twice).
// Four-on-the-floor kick, 16th-note bass and hi-hats, a quick arpeggio all the way through;
// the lead melody joins from bar 5, and a snare roll builds into the halfway point and the loop restart.

function makeMusic() {
  const BPM = 160;
  const beat = 60 / BPM;
  const eighth = beat / 2;
  const sixteenth = beat / 4;
  const BARS = 16;
  const buf = makeBuffer(BARS * 4 * beat);

  // For each chord: bass root note, three chord notes (MIDI numbers) and a lead melody.
  // Melody items are [eighth-note position within the 2 bars, MIDI note, length in eighths].
  const chords = [
    { root: 45, tones: [57, 60, 64], lead: [[0, 76, 3], [3, 74, 1], [4, 72, 2], [6, 69, 2], [8, 72, 2], [10, 74, 2], [12, 76, 4]] }, // Am
    { root: 41, tones: [53, 57, 60], lead: [[0, 77, 3], [3, 76, 1], [4, 72, 2], [6, 69, 2], [8, 72, 2], [10, 76, 2], [12, 77, 4]] }, // F
    { root: 48, tones: [60, 64, 67], lead: [[0, 79, 3], [3, 76, 1], [4, 72, 2], [6, 76, 2], [8, 79, 2], [10, 76, 2], [12, 79, 4]] }, // C
    { root: 43, tones: [55, 59, 62], lead: [[0, 74, 3], [3, 71, 1], [4, 74, 2], [6, 79, 2], [8, 77, 2], [10, 74, 2], [12, 71, 2], [14, 74, 2]] }, // G
  ];
  const ARP_ORDER = [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 2, 3, 2, 1]; // which note on each 16th
  const BASS_OCTAVE = [0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 12, 0, 12]; // bass pattern over one bar of 16ths

  for (let bar = 0; bar < BARS; bar++) {
    const chord = chords[Math.floor(bar / 2) % 4];
    const barStart = bar * 4 * beat;

    // Bass: pumping 16th notes with octave jumps (a saw wave gives it some grit).
    BASS_OCTAVE.forEach((jump, i) => {
      tone(buf, { start: barStart + i * sixteenth, dur: sixteenth * 0.8, f0: midiToHz(chord.root + jump), type: 'saw', vol: 0.3 });
    });

    // Arpeggio: fast plucky notes through the chord (an octave-up note is added as the 4th).
    const arpNotes = [...chord.tones, chord.tones[0] + 12];
    ARP_ORDER.forEach((n, i) => {
      tone(buf, { start: barStart + i * sixteenth, dur: sixteenth * 0.9, f0: midiToHz(arpNotes[n]), type: 'square', duty: 0.25, vol: 0.2 });
    });

    // Drums: kick every beat (plus an extra one before the next bar on odd bars),
    // snare + clap on beats 2 and 4, hi-hat on every 16th with the off-beats louder.
    for (let b = 0; b < 4; b++) {
      const t = barStart + b * beat;
      tone(buf, { start: t, dur: 0.14, f0: 150, f1: 45, type: 'sine', vol: 0.8 });
      if (b % 2 === 1) {
        tone(buf, { start: t, dur: 0.12, f0: 0, type: 'noise', vol: 0.4 });
        tone(buf, { start: t, dur: 0.08, f0: 210, f1: 150, type: 'triangle', vol: 0.3 });
      }
    }
    if (bar % 2 === 1) {
      tone(buf, { start: barStart + 3.5 * beat, dur: 0.12, f0: 150, f1: 45, type: 'sine', vol: 0.7 });
    }
    for (let s = 0; s < 16; s++) {
      const loud = s % 4 === 2; // the "and" of each beat
      tone(buf, { start: barStart + s * sixteenth, dur: 0.03, f0: 0, type: 'hat', vol: loud ? 0.3 : 0.12 });
    }

    // Snare roll in the last beat of bars 8 and 16: 16th notes that get louder.
    if (bar === 7 || bar === 15) {
      for (let s = 0; s < 4; s++) {
        tone(buf, { start: barStart + 3 * beat + s * sixteenth, dur: 0.08, f0: 0, type: 'noise', vol: 0.25 + s * 0.12 });
      }
    }

    // Lead melody from bar 5 onwards, once per chord (every 2 bars).
    if (bar >= 4 && bar % 2 === 0) {
      for (const [pos, midi, len] of chord.lead) {
        tone(buf, { start: barStart + pos * eighth, dur: len * eighth * 0.95, f0: midiToHz(midi), type: 'square', duty: 0.5, vol: 0.2, env: 'hold' });
      }
    }
  }
  return buf;
}

// ---- Run ---------------------------------------------------------------------

fs.mkdirSync(OUT_DIR, { recursive: true });

for (const [name, build] of Object.entries(effects)) {
  const buf = makeBuffer(1.4); // long enough for the longest effect (gameWin)
  build(buf);
  // trim the silence off the end so the files stay tiny
  let end = buf.length;
  while (end > 0 && Math.abs(buf[end - 1]) < 0.0005) end--;
  const trimmed = buf.slice(0, end + Math.round(0.02 * RATE));
  normalise(trimmed, 0.8);
  writeWav(name, trimmed);
}

const music = makeMusic();
normalise(music, 0.85);
writeWav('bgMusic', music);
