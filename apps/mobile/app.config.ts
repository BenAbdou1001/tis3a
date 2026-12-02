import type { ConfigContext, ExpoConfig } from 'expo/config'

// Expo config. Brand: docs/brand (ink #0E0E10 background, paper mark, lapis dot). Arabic first: RTL forced.
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'تسعة',
  slug: 'tis3a',
  scheme: 'tis3a',
  version: '0.0.1',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  userInterfaceStyle: 'automatic',
  backgroundColor: '#0E0E10',
  ios: {
    bundleIdentifier: 'app.tis3a',
    supportsTablet: true,
  },
  android: {
    package: 'app.tis3a',
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon.png',
      backgroundColor: '#0E0E10',
    },
  },
  web: {
    bundler: 'metro',
    favicon: './assets/images/favicon.png',
  },
  extra: {
    supportsRTL: true,
    forcesRTL: true,
  },
  plugins: [
    'expo-router',
    'expo-font',
    'expo-localization',
    // Source-map upload (organization, project) is configured with the deployment (C0.3).
    '@sentry/react-native',
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        imageWidth: 160,
        resizeMode: 'contain',
        backgroundColor: '#0E0E10',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
})
