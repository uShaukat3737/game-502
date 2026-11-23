// firebaseConfig.js
// Paste your own Firebase web-app config here
// (Firebase console -> Project settings -> General -> Your apps -> Web app -> Config).
// While these are placeholders, the app saves history locally on the device instead.

export const firebaseConfig = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT.appspot.com',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID',
};

export const isFirebaseConfigured = !firebaseConfig.apiKey.startsWith('YOUR_');
