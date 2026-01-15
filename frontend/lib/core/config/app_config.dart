class AppConfig {
  // API Configuration
  // Change these based on your environment:
  // - Android Emulator: http://10.0.2.2:3000
  // - iOS Simulator: http://localhost:3000
  // - Real Device: http://YOUR_LOCAL_IP:3000 (e.g., http://192.168.1.100:3000)
  
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://192.168.1.35:3000',
  );
  
  static const String apiTimeout = String.fromEnvironment(
    'API_TIMEOUT',
    defaultValue: '30',
  );
  
  // App Configuration
  static const String appName = 'ScAN';
  static const String appVersion = '1.0.0';
  
  // Feature Flags
  static const bool enableOfflineMode = true;
  static const bool enableAnalytics = false;
  
  // Storage Keys
  static const String tokenKey = 'access_token';
  static const String userKey = 'user_data';
}
