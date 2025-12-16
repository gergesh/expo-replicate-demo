const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);

const replicateSrc = path.resolve(__dirname, "packages/replicate/src");

// Watch the local packages directory
config.watchFolders = [
  path.resolve(__dirname, "packages/replicate"),
];

// Resolve @trestleinc/replicate to source files, handle $/ path aliases,
// and redirect browser-only modules to React Native polyfills
config.resolver.resolveRequest = (context, moduleName, platform) => {
  // Redirect replicate client to source
  if (moduleName === "@trestleinc/replicate/client") {
    return {
      filePath: path.resolve(replicateSrc, "client/index.ts"),
      type: "sourceFile",
    };
  }

  // Redirect replicate server to source
  if (moduleName === "@trestleinc/replicate/server") {
    return {
      filePath: path.resolve(replicateSrc, "server/index.ts"),
      type: "sourceFile",
    };
  }

  // Handle $/ path aliases from replicate package
  if (moduleName.startsWith("$/")) {
    const relativePath = moduleName.slice(2); // Remove $/
    // Try .ts first, then .js
    const tsPath = path.resolve(replicateSrc, relativePath.replace(/\.js$/, ".ts"));
    return {
      filePath: tsPath,
      type: "sourceFile",
    };
  }

  // ========================================
  // React Native Polyfills for browser APIs
  // ========================================

  // Redirect isomorphic-webcrypto/src/react-native to main package
  if (moduleName === "isomorphic-webcrypto/src/react-native") {
    return context.resolveRequest(context, "isomorphic-webcrypto", platform);
  }

  // Redirect lib0's webcrypto to our polyfill
  if (moduleName === "lib0/webcrypto") {
    return {
      filePath: path.resolve(__dirname, "lib/webcrypto-polyfill.js"),
      type: "sourceFile",
    };
  }

  // Redirect idb-keyval to our MMKV-based replacement
  if (moduleName === "idb-keyval") {
    return {
      filePath: path.resolve(__dirname, "lib/storage/idb-keyval.ts"),
      type: "sourceFile",
    };
  }

  // Redirect y-indexeddb to our MMKV-based replacement
  if (moduleName === "y-indexeddb") {
    return {
      filePath: path.resolve(__dirname, "lib/storage/y-indexeddb.ts"),
      type: "sourceFile",
    };
  }

  // Default resolution
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
