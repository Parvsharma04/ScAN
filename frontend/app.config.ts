import type { ExpoConfig } from 'expo/config';

/**
 * App configuration. Release builds set these from CI:
 *   APP_VERSION            e.g. "1.2.0" (from the git tag v1.2.0)
 *   ANDROID_VERSION_CODE   must increase with every Play Store upload
 *   EXPO_PUBLIC_API_BASE_URL  where the backend lives (read in src/config.ts)
 */
const version = process.env.APP_VERSION ?? '1.0.0';
const versionCode = Number(process.env.ANDROID_VERSION_CODE ?? 1);

const config: ExpoConfig = {
  name: 'ScAN',
  slug: 'scan-app',
  version,
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  newArchEnabled: true,
  scheme: 'scan',
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#F7F8F7',
    dark: { image: './assets/splash-icon.png', backgroundColor: '#101412' },
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.scan.app',
    buildNumber: String(versionCode),
    infoPlist: {
      NSCameraUsageDescription: 'ScAN uses the camera to scan barcodes on your food.',
    },
  },
  android: {
    package: 'com.scan.app',
    versionCode,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#1F6F4A',
    },
    edgeToEdgeEnabled: true,
    permissions: ['android.permission.CAMERA'],
    // Camera only. Drop permissions the Expo template adds by default.
    blockedPermissions: [
      'android.permission.RECORD_AUDIO',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.SYSTEM_ALERT_WINDOW',
    ],
  },
  web: {
    favicon: './assets/favicon.png',
    bundler: 'metro',
  },
  plugins: [
    'expo-router',
    ['expo-camera', { cameraPermission: 'ScAN uses the camera to scan barcodes on your food.', recordAudioAndroid: false }],
    'expo-secure-store',
    './plugins/with-release-signing.js',
  ],
  experiments: { typedRoutes: false },
};

export default config;
