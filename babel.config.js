module.exports = function(api) {
  api.cache(true);
  
  const plugins = [
    'nativewind/babel',
    'react-native-reanimated/plugin', // Must be last
  ];

  // Remove console.log statements in production builds
  if (process.env.NODE_ENV === 'production' || process.env.BABEL_ENV === 'production') {
    plugins.unshift('transform-remove-console');
  }

  return {
    presets: ['babel-preset-expo'],
    plugins,
  };
};
