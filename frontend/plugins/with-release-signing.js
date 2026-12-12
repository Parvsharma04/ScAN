// Signs Android release builds with your own keystore when ANDROID_KEYSTORE_PATH is set
// (the release workflow sets it from GitHub secrets). Without it, release builds keep
// Expo's default debug signing, which is fine for testing but can't go on the Play Store.
const { withAppBuildGradle } = require('expo/config-plugins');

const RELEASE_SIGNING = `
        release {
            if (System.getenv('ANDROID_KEYSTORE_PATH')) {
                storeFile file(System.getenv('ANDROID_KEYSTORE_PATH'))
                storePassword System.getenv('ANDROID_KEYSTORE_PASSWORD')
                keyAlias System.getenv('ANDROID_KEY_ALIAS')
                keyPassword System.getenv('ANDROID_KEY_PASSWORD')
            }
        }`;

const USE_RELEASE_SIGNING =
  "signingConfig System.getenv('ANDROID_KEYSTORE_PATH') ? signingConfigs.release : signingConfigs.debug";

/** @param {string} gradle */
function addReleaseSigning(gradle) {
  if (gradle.includes("System.getenv('ANDROID_KEYSTORE_PATH')")) return gradle;

  const withConfig = gradle.replace(/signingConfigs\s*\{/, (match) => match + RELEASE_SIGNING);
  const withBuildType = withConfig.replace(
    /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/,
    (_, before) => before + USE_RELEASE_SIGNING,
  );
  if (withConfig === gradle || withBuildType === withConfig) {
    throw new Error('with-release-signing: android/app/build.gradle has an unexpected shape.');
  }
  return withBuildType;
}

/** @type {import('expo/config-plugins').ConfigPlugin} */
module.exports = (config) =>
  withAppBuildGradle(config, (mod) => {
    mod.modResults.contents = addReleaseSigning(mod.modResults.contents);
    return mod;
  });
