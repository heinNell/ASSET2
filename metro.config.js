const { getDefaultConfig } = require('expo/metro-config');

module.exports = (async () => {
  const config = await getDefaultConfig(__dirname);

  config.resolver.resolveRequest = (context, moduleName, platform) => {
    if (
      platform === 'web' &&
      moduleName.includes('react-native/Libraries/Utilities/codegenNativeCommands')
    ) {
      return context.resolveRequest(context, './mock/codegenNativeCommands', platform);
    }
    if (platform === 'web' && moduleName === 'react-native-maps') {
      return context.resolveRequest(context, './mock/react-native-maps', platform);
    }
    return context.resolveRequest(context, moduleName, platform);
  };

  return config;
})();