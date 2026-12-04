// Expo's default Metro config. (Sarav wraps it with Sentry; add that when Gurukool's crash-reporting spec lands.)
const { getDefaultConfig } = require('expo/metro-config');

module.exports = getDefaultConfig(__dirname);
