import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Where the API lives. Set EXPO_PUBLIC_API_BASE_URL in frontend/.env (dev) or as a
 * GitHub variable (release builds). Without it we guess the local dev server.
 */
function resolveApiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, '');

  // In development, reach the backend on the same computer that runs Expo.
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host) return `http://${host}:3000`;
  return Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
}

export const API_BASE_URL = resolveApiBaseUrl();

export const PRIVACY_POLICY_URL = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL ?? '';
