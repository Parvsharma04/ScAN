# Quick Start Guide 🚀

## Prerequisites Check

Before running the app, ensure you have:

- ✅ Flutter SDK (3.0.0 or higher)
- ✅ Dart SDK
- ✅ Xcode (for iOS) or Android Studio (for Android)
- ✅ A physical device or emulator/simulator

## Quick Setup (Automated)

### macOS/Linux

```bash
# Make the script executable
chmod +x setup_and_run.sh

# Run the setup script
./setup_and_run.sh
```

The script will:
1. Clean previous builds
2. Install dependencies
3. Generate required code
4. Set up iOS pods (if on macOS)
5. Offer to run the app

## Manual Setup

### Step 1: Install Dependencies

```bash
flutter pub get
```

### Step 2: Generate Code

```bash
flutter pub run build_runner build --delete-conflicting-outputs
```

### Step 3: iOS Setup (macOS only)

```bash
cd ios
pod install
cd ..
```

### Step 4: Run the App

**iOS:**
```bash
flutter run -d ios
```

**Android:**
```bash
flutter run -d android
```

**Specific Device:**
```bash
# List devices
flutter devices

# Run on specific device
flutter run -d <device-id>
```

## First Time Running

### iOS Simulator

1. Open Xcode
2. Go to Xcode → Open Developer Tool → Simulator
3. Choose an iPhone model (iPhone 14 or newer recommended)
4. Run `flutter run -d ios`

### Android Emulator

1. Open Android Studio
2. Go to Tools → Device Manager
3. Create a new virtual device (Pixel 5 or newer recommended)
4. Start the emulator
5. Run `flutter run -d android`

### Physical Device

**iOS:**
1. Connect your iPhone via USB
2. Trust the computer on your device
3. In Xcode, add your Apple ID (Xcode → Preferences → Accounts)
4. Open `ios/Runner.xcworkspace` in Xcode
5. Select your device and click Run

**Android:**
1. Enable Developer Mode on your Android device
2. Enable USB Debugging
3. Connect via USB
4. Accept USB debugging prompt on device
5. Run `flutter run -d android`

## Common Issues

### Issue: "No devices found"

**Solution:**
```bash
# Check connected devices
flutter devices

# If emulator/simulator not listed, start it manually
# iOS: Open from Xcode
# Android: Start from Android Studio
```

### Issue: "CocoaPods not installed"

**Solution:**
```bash
sudo gem install cocoapods
cd ios
pod install
cd ..
```

### Issue: "Build failed" or "Dependency errors"

**Solution:**
```bash
flutter clean
flutter pub get
flutter pub run build_runner build --delete-conflicting-outputs
```

### Issue: Camera permission not working

**Solution:**
- Check that permissions are in Info.plist (iOS) or AndroidManifest.xml (Android)
- Uninstall and reinstall the app
- Grant permissions in device settings

### Issue: ML Kit errors

**Solution:**
- Ensure internet connection for first-time model downloads
- ML Kit downloads models on first use (~5-10 MB)
- Wait a few moments after first launch

## Project Structure

```
frontend/
├── lib/
│   ├── core/theme/          # Design system
│   ├── models/              # Data models
│   ├── providers/           # State management
│   ├── screens/             # App screens
│   ├── services/            # Business logic
│   ├── widgets/             # Reusable widgets
│   └── main.dart            # Entry point
├── android/                 # Android native code
├── ios/                     # iOS native code
├── assets/                  # Images, fonts, etc.
└── pubspec.yaml            # Dependencies
```

## Testing the App

### Scan Feature
1. Open the app → Navigate to Scan tab
2. Point camera at any grocery item
3. Tap the capture button
4. View AI detection results
5. Confirm and add to pantry

### Pantry Feature
1. Navigate to Pantry tab
2. View your scanned items
3. Swipe right to mark as "used"
4. Swipe left to remove

### Recipe Feature
1. Navigate to Recipes tab
2. View recipe suggestions based on pantry
3. Check ingredient availability
4. Order missing items

## Performance Tips

- First launch may be slower (ML model downloads)
- Scanning works best in good lighting
- Keep camera steady for better accuracy
- Use high-contrast backgrounds for better detection

## Building for Release

### iOS

```bash
flutter build ios --release
```

Then open in Xcode for signing and uploading to App Store.

### Android

```bash
flutter build apk --release
# or
flutter build appbundle --release
```

APK will be in `build/app/outputs/flutter-apk/`

## Next Steps

1. ✅ Set up and run the app
2. 🎨 Customize colors in `lib/core/theme/app_theme.dart`
3. 📝 Add your own recipes in `lib/providers/recipe_provider.dart`
4. 🔗 Configure delivery app links
5. 📊 Implement analytics (optional)

## Need Help?

- Check the main README.md for detailed documentation
- Review Flutter documentation: https://flutter.dev/docs
- Check ML Kit documentation: https://developers.google.com/ml-kit

---

**Happy Coding! 🎉**
