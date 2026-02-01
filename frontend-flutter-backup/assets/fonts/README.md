# Font Setup

This app uses the **Inter** font family for a clean, modern look.

## Download Inter Font

1. Visit [Google Fonts - Inter](https://fonts.google.com/specimen/Inter)
2. Click "Download family"
3. Extract the ZIP file

## Install Fonts

Copy the following font files to `assets/fonts/`:

- `Inter-Regular.ttf`
- `Inter-Medium.ttf`
- `Inter-SemiBold.ttf`
- `Inter-Bold.ttf`

Your directory structure should look like:

```
assets/
└── fonts/
    ├── Inter-Regular.ttf
    ├── Inter-Medium.ttf
    ├── Inter-SemiBold.ttf
    └── Inter-Bold.ttf
```

## Alternative: Use System Fonts

If you prefer to use system fonts instead of Inter, update `lib/core/theme/app_theme.dart`:

### iOS (SF Pro)

```dart
class AppTypography {
  static const String fontFamily = '.SF Pro Text'; // iOS system font
  // ... rest of the code
}
```

### Android (Roboto)

```dart
class AppTypography {
  static const String fontFamily = 'Roboto'; // Android system font
  // ... rest of the code
}
```

Then remove or comment out the fonts section in `pubspec.yaml`.

## Verify Font Loading

After adding fonts, run:

```bash
flutter clean
flutter pub get
flutter run
```

The app should now display text using the Inter font family.
