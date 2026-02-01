# 🛒 Grocery Scan App - Flutter

A highly polished, consumer-grade mobile app for scanning and managing Indian groceries with AI-powered detection. Built with Flutter for both iOS and Android.

## ✨ Features

### 🎯 Core Features
- **Smart Scanning**: Scan groceries using camera, barcode, or text recognition
- **AI Detection**: Powered by Google ML Kit for accurate item identification
- **Digital Pantry**: Organize and track your grocery inventory
- **Recipe Suggestions**: Get recipe recommendations based on available ingredients
- **Order Integration**: Quick links to Zepto, Blinkit, and Swiggy Instamart

### 🎨 Design Highlights
- Clean, modern UI with 8pt grid system
- Smooth animations and haptic feedback
- Offline-first architecture with local storage
- Swipe actions for quick interactions
- Real-time confidence indicators

## 📱 Screenshots

### Scan Screen
- Full-screen camera preview with animated reticle
- Flash toggle and gallery upload
- Real-time detection feedback

### Pantry Screen
- Grid layout with category grouping
- Swipe to mark as used or remove
- Insights bar showing total items and low stock alerts

### Recipe Screen
- Smart recipe recommendations
- Ingredient availability percentage
- One-tap ordering for missing items

### Profile Screen
- Dietary preferences
- Notification controls
- App settings and privacy

## 🚀 Getting Started

### Prerequisites

- Flutter SDK (>=3.0.0)
- Dart SDK
- Xcode (for iOS development)
- Android Studio (for Android development)
- CocoaPods (for iOS)

### Installation

1. **Clone the repository**
   ```bash
   cd /Users/parvsharma/Documents/frontend
   ```

2. **Install dependencies**
   ```bash
   flutter pub get
   ```

3. **Generate Hive adapters**
   ```bash
   flutter pub run build_runner build --delete-conflicting-outputs
   ```

### iOS Setup

1. **Navigate to iOS folder**
   ```bash
   cd ios
   pod install
   cd ..
   ```

2. **Update Info.plist**
   Add camera and photo library permissions to `ios/Runner/Info.plist`:
   ```xml
   <key>NSCameraUsageDescription</key>
   <string>This app needs camera access to scan groceries</string>
   <key>NSPhotoLibraryUsageDescription</key>
   <string>This app needs photo library access to select images</string>
   ```

3. **Set minimum iOS version**
   Ensure `ios/Podfile` has:
   ```ruby
   platform :ios, '12.0'
   ```

### Android Setup

1. **Update AndroidManifest.xml**
   Permissions are already configured in `android/app/src/main/AndroidManifest.xml`:
   ```xml
   <uses-permission android:name="android.permission.CAMERA" />
   <uses-permission android:name="android.permission.VIBRATE" />
   <uses-permission android:name="android.permission.INTERNET" />
   ```

2. **Set minimum SDK version**
   In `android/app/build.gradle`:
   ```gradle
   minSdkVersion 21
   compileSdkVersion 34
   targetSdkVersion 34
   ```

### Running the App

**iOS Simulator**
```bash
flutter run -d ios
```

**Android Emulator**
```bash
flutter run -d android
```

**Physical Device**
```bash
# List connected devices
flutter devices

# Run on specific device
flutter run -d <device-id>
```

## 📦 Project Structure

```
lib/
├── core/
│   └── theme/
│       └── app_theme.dart          # Design system (colors, typography, spacing)
├── models/
│   ├── grocery_item.dart           # Pantry item model
│   ├── recipe.dart                 # Recipe model
│   └── detection_result.dart       # AI detection result model
├── providers/
│   ├── pantry_provider.dart        # Pantry state management
│   └── recipe_provider.dart        # Recipe state management
├── screens/
│   ├── main_screen.dart            # Bottom navigation scaffold
│   ├── scan_screen.dart            # Camera & scanning interface
│   ├── pantry_screen.dart          # Inventory management
│   ├── recipe_screen.dart          # Recipe recommendations
│   └── profile_screen.dart         # Settings & preferences
├── services/
│   └── detection_service.dart      # ML Kit integration
├── widgets/
│   ├── detection_bottom_sheet.dart # AI result display
│   └── quantity_selector_sheet.dart # Item quantity selector
└── main.dart                       # App entry point
```

## 🛠 Technologies Used

### Core
- **Flutter** - Cross-platform UI framework
- **Dart** - Programming language

### State Management
- **Riverpod** - Reactive state management

### Camera & Detection
- **camera** - Camera access and control
- **image_picker** - Gallery image selection
- **google_ml_kit** - AI/ML capabilities
- **google_mlkit_barcode_scanning** - Barcode detection
- **google_mlkit_text_recognition** - OCR
- **google_mlkit_image_labeling** - Image classification

### Storage
- **hive** - Fast, local NoSQL database
- **hive_flutter** - Hive integration for Flutter

### UI/UX
- **flutter_slidable** - Swipe actions
- **shimmer** - Loading skeletons
- **flutter_animate** - Smooth animations
- **vibration** - Haptic feedback

### Utilities
- **url_launcher** - Deep linking to delivery apps
- **permission_handler** - Runtime permissions
- **uuid** - Unique ID generation
- **intl** - Internationalization

## 🎨 Design System

### Colors
- **Primary**: Fresh Green (#10B981)
- **Accent**: Warm Yellow (#FBBF24)
- **Background**: Off-white (#FAFAFA)

### Typography
- **Font Family**: Inter
- **Sizes**: h1-h4, body, labels
- **Weights**: Regular, Medium, Semi-Bold, Bold

### Spacing
- 8pt grid system (xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48)

### Components
- Rounded corners (8-24px)
- Soft shadows
- Smooth transitions (150-500ms)

## 🔧 Configuration

### Fonts
Download Inter font family and add to `assets/fonts/`:
- Inter-Regular.ttf
- Inter-Medium.ttf
- Inter-SemiBold.ttf
- Inter-Bold.ttf

### Assets
Create directories:
```
assets/
├── images/
├── animations/
├── icons/
└── fonts/
```

## 📝 Key Features Implementation

### Barcode Scanning
Uses Google ML Kit to detect and decode various barcode formats (EAN, UPC, QR codes, etc.)

### Text Recognition (OCR)
Extracts text from product labels and packaging for item identification

### Image Labeling
AI-powered grocery detection using ML Kit's image classification

### Local Storage
Hive database for offline-first pantry management with automatic persistence

### Haptic Feedback
Contextual vibrations for user actions (light, medium, success patterns)

### Deep Linking
Integration with popular Indian grocery delivery apps:
- Zepto
- Blinkit
- Swiggy Instamart

## 🚧 Future Enhancements

- [ ] Voice input for hands-free scanning
- [ ] Auto-expiry tracking based on item type
- [ ] Smart refill reminders
- [ ] Household sharing/sync
- [ ] Nutrition information
- [ ] Shopping list generation
- [ ] Multi-language support
- [ ] Cloud backup & sync

## 🐛 Troubleshooting

### Camera not working
- Ensure permissions are granted in device settings
- Check Info.plist (iOS) or AndroidManifest.xml (Android)
- Restart the app after granting permissions

### ML Kit errors
- Run `flutter clean` and `flutter pub get`
- Ensure Google Services are properly configured
- Check internet connection for first-time model downloads

### Build errors
```bash
# Clean build cache
flutter clean

# Get dependencies
flutter pub get

# Rebuild
flutter run
```

### Hive errors
```bash
# Regenerate adapters
flutter pub run build_runner build --delete-conflicting-outputs
```

## 📄 License

This project is created for educational purposes.

## 👥 Contributing

This is a demo project. Feel free to fork and customize for your needs.

## 📧 Support

For issues and questions, please create an issue in the repository.

---

**Built with ❤️ using Flutter**
