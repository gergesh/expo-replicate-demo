const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);

const replicateSrc = path.resolve(__dirname, "packages/replicate/src");

// Watch the local packages directory
config.watchFolders = [
  path.resolve(__dirname, "packages/replicate"),
];

// Resolve @trestleinc/replicate to source files and handle $/ path aliases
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

  // Default resolution
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
