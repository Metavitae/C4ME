module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    // react-native-reanimated v4 moved its babel transform into the separate
    // react-native-worklets package (confirmed by checking node_modules
    // directly, not guessed) — required by @shopify/react-native-skia at
    // runtime even though this app doesn't call reanimated/worklets APIs
    // directly. Must be last in this array per Reanimated's own docs.
    plugins: ["react-native-worklets/plugin"],
  };
};
