const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Configure transformer to handle private properties for Hermes
config.transformer = {
  ...config.transformer,
  getTransformOptions: async () => ({
    transform: {
      experimentalImportSupport: false,
      inlineRequires: true,
    },
  }),
  // Ensure Hermes bytecode compilation is disabled during development
  hermesCommand: undefined,
};

module.exports = config;
