// API Configuration
// API Configuration
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://192.168.1.40:3000';
export const API_TIMEOUT = 30000; // 30 seconds

// App Configuration
export const APP_NAME = 'ScAN';
export const APP_VERSION = '1.0.0';

// Feature Flags
export const ENABLE_OFFLINE_MODE = true;
export const ENABLE_ANALYTICS = false;

// Storage Keys
export const STORAGE_KEYS = {
    TOKEN: 'access_token',
    USER: 'user_data',
    ONBOARDING_COMPLETE: 'onboarding_complete',
    PANTRY_CACHE: 'pantry_cache',
} as const;
