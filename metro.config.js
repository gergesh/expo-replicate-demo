/**
 * Metro configuration for React Native with local replicate package.
 *
 * Only handles source file resolution for local development.
 * No module redirects needed - the library is properly structured.
 */
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);

const replicateSrc = path.resolve(__dirname, "packages/replicate/src");

// Watch the local packages directory for hot reloading
config.watchFolders = [
  path.resolve(__dirname, "packages/replicate"),
];

// Resolve @trestleinc/replicate to source files during development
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

  // Handle $/ path alias from replicate package
  if (moduleName.startsWith("$/")) {
    const relativePath = moduleName.slice(2).replace(/\.js$/, ".ts");
    return {
      filePath: path.resolve(replicateSrc, relativePath),
      type: "sourceFile",
    };
  }

  // Handle .js -> .ts resolution for relative imports within replicate source
  if (
    context.originModulePath?.includes("packages/replicate/src") &&
    moduleName.startsWith("./") &&
    moduleName.endsWith(".js")
  ) {
    const originDir = path.dirname(context.originModulePath);
    const tsPath = path.resolve(originDir, moduleName.replace(/\.js$/, ".ts"));
    return {
      filePath: tsPath,
      type: "sourceFile",
    };
  }

  // Default resolution
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
