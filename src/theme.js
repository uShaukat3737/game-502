// theme.js
// One place for the app's colours, fonts and glow helpers ("Retro Arcade" neon theme).
// Dark navy cabinet background, neon outlines, and one colour per suit.

export const colors = {
  bg: '#070B1A', // arcade-cabinet navy
  bgAlt: '#0C1330',
  surface: '#111B3F',
  surfaceLight: '#1A2A5C',
  border: '#2B4A9A',
  text: '#EAF4FF',
  textDim: '#8FA8D6',
  primary: '#3DE0FF', // neon cyan
  primaryDark: '#1796B3',
  accent: '#C06BFF', // neon purple
  teal: '#5CF2D6', // "RETRO ARCADE EDITION" subtitle colour
  danger: '#FF3B4E',
  success: '#2BE36B',
  warning: '#FFA01F',
  cardBackBg: '#0B1740',
  cardBackLine: '#3D7BFF',
};

// Each suit has its own neon colour: `main` for the symbols, `frame` for the
// card border and `bg` for the card face.
export const suitColors = {
  S: { main: '#4D7CFF', frame: '#7B5CFF', bg: '#110F33' }, // spades: blue on purple
  H: { main: '#FF3B4E', frame: '#3F8CFF', bg: '#0C1B42' }, // hearts: red on blue
  D: { main: '#FFA01F', frame: '#1FB8A8', bg: '#0A2530' }, // diamonds: orange on teal
  C: { main: '#2BE36B', frame: '#22C46A', bg: '#082416' }, // clubs: green on green
};

export const radius = { sm: 6, md: 10, lg: 14, pill: 999 };

export const spacing = (n) => n * 4;

// Pixel fonts (loaded in App.js): `pixel` for titles and labels, `body` for readable text.
export const fonts = {
  pixel: 'PressStart2P_400Regular',
  body: 'VT323_400Regular',
};

export const font = {
  title: 40,
  h1: 18,
  h2: 14,
  body: 20, // VT323 is small for its size, so body text is bigger than usual
  small: 16,
};

// Neon glow around a box (View). Works as a style object.
export const boxGlow = (color, strength = 8) => ({
  shadowColor: color,
  shadowOpacity: 0.9,
  shadowRadius: strength,
  shadowOffset: { width: 0, height: 0 },
  elevation: Math.round(strength / 2),
});

// Neon glow around text. Works as a style object.
export const textGlow = (color, strength = 10) => ({
  textShadowColor: color,
  textShadowRadius: strength,
  textShadowOffset: { width: 0, height: 0 },
});
