const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Allow CSV files to be bundled as assets
config.resolver.assetExts.push('csv');

module.exports = config;
