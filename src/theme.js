// theme.js
// One place for the app's colours, spacing and font sizes ("Midnight Ember" theme).

export const colors = {
  bg: '#0E1424', // deep midnight background
  bgAlt: '#161F36',
  surface: '#1E2A47',
  surfaceLight: '#2A3961',
  border: '#33466F',
  text: '#F2F4FA',
  textDim: '#9AA6C4',
  primary: '#FF8A3D', // ember orange
  primaryDark: '#D9621A',
  accent: '#3DD6C4', // teal
  danger: '#FF5470',
  success: '#4ADE80',
  warning: '#FACC15',
  cardFace: '#FFFDF7',
  cardRed: '#D7263D',
  cardBlack: '#1B1B2F',
  cardBack1: '#5B3FD9',
  cardBack2: '#8C6CFF',
};

export const radius = { sm: 8, md: 14, lg: 22, pill: 999 };

export const spacing = (n) => n * 4;

export const font = {
  title: 34,
  h1: 24,
  h2: 19,
  body: 15,
  small: 12,
};
