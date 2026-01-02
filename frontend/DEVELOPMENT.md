# Development Guide

## Architecture Overview

This Flutter app follows a clean architecture pattern with clear separation of concerns:

### Layers

1. **Presentation Layer** (`lib/screens/`, `lib/widgets/`)
   - UI components
   - User interaction handling
   - State consumption

2. **Business Logic Layer** (`lib/providers/`, `lib/services/`)
   - State management (Riverpod)
   - Business rules
   - ML detection logic

3. **Data Layer** (`lib/models/`)
   - Data models
   - Hive adapters
   - Type definitions

## State Management

We use **Riverpod** for state management:

```dart
// Provider definition
final pantryProvider = StateNotifierProvider<PantryNotifier, List<GroceryItem>>((ref) {
  return PantryNotifier();
});

// Using in widget
class MyWidget extends ConsumerWidget {
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final items = ref.watch(pantryProvider);
    return ListView.builder(...);
  }
}
```

### Key Providers

- `pantryProvider` - Manages grocery inventory
- `recipeProvider` - Manages recipe data
- `recommendedRecipesProvider` - Computed provider for recipe suggestions
- `pantryInsightsProvider` - Computed provider for statistics

## Data Persistence

Using **Hive** for local storage:

```dart
// 1. Define model with annotations
@HiveType(typeId: 0)
class GroceryItem extends HiveObject {
  @HiveField(0)
  final String id;
  // ...
}

// 2. Generate adapter
// flutter pub run build_runner build

// 3. Register adapter
Hive.registerAdapter(GroceryItemAdapter());

// 4. Use in provider
final box = await Hive.openBox<GroceryItem>('pantry');
await box.put(item.id, item);
```

## ML Kit Integration

### Detection Flow

1. **Capture Image** - Camera or gallery
2. **Process with ML Kit** - Multiple detection methods
3. **Present Results** - Confidence scores and alternatives
4. **User Confirmation** - Manual correction if needed

### Detection Methods (Priority Order)

```dart
Future<DetectionResult?> detectItem(InputImage image) async {
  // 1. Try barcode (highest accuracy)
  final barcodeResult = await scanBarcode(image);
  if (barcodeResult != null) return barcodeResult;

  // 2. Try image labeling (good for fresh produce)
  final imageResult = await detectGrocery(image);
  if (imageResult != null && imageResult.confidence > 0.6) {
    return imageResult;
  }

  // 3. Try text recognition (fallback)
  final textResult = await recognizeText(image);
  if (textResult != null) return textResult;

  return imageResult;
}
```

## Adding New Features

### Adding a New Screen

1. Create screen file in `lib/screens/`:

```dart
class NewScreen extends ConsumerWidget {
  const NewScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      appBar: AppBar(title: const Text('New Screen')),
      body: // Your content
    );
  }
}
```

2. Add to bottom navigation in `main_screen.dart`

### Adding a New Provider

```dart
// 1. Create provider
final myProvider = StateNotifierProvider<MyNotifier, MyState>((ref) {
  return MyNotifier();
});

// 2. Create notifier
class MyNotifier extends StateNotifier<MyState> {
  MyNotifier() : super(MyState.initial());

  void updateState() {
    state = state.copyWith(/* changes */);
  }
}

// 3. Use in widget
final myState = ref.watch(myProvider);
```

### Adding a New Model

```dart
// 1. Create model with Hive annotations
@HiveType(typeId: X) // Use unique ID
class MyModel extends HiveObject {
  @HiveField(0)
  final String id;
  
  MyModel({required this.id});
}

// 2. Generate adapter
// flutter pub run build_runner build

// 3. Register in main.dart
Hive.registerAdapter(MyModelAdapter());
```

## Design System Usage

### Colors

```dart
import '../core/theme/app_theme.dart';

Container(
  color: AppColors.primary,
  child: Text(
    'Hello',
    style: AppTypography.h3.copyWith(
      color: AppColors.textPrimary,
    ),
  ),
)
```

### Spacing

```dart
Padding(
  padding: const EdgeInsets.all(AppSpacing.md),
  child: Column(
    children: [
      Text('Item 1'),
      SizedBox(height: AppSpacing.sm),
      Text('Item 2'),
    ],
  ),
)
```

### Shadows & Radius

```dart
Container(
  decoration: BoxDecoration(
    borderRadius: BorderRadius.circular(AppRadius.md),
    boxShadow: [AppShadows.sm],
  ),
)
```

## Performance Best Practices

### 1. Use const constructors

```dart
const Text('Hello') // ✅ Good
Text('Hello')       // ❌ Avoid
```

### 2. Optimize list rendering

```dart
ListView.builder(
  itemCount: items.length,
  itemBuilder: (context, index) {
    final item = items[index];
    return ItemWidget(key: ValueKey(item.id), item: item);
  },
)
```

### 3. Lazy load images

```dart
Image.network(
  url,
  loadingBuilder: (context, child, progress) {
    if (progress == null) return child;
    return CircularProgressIndicator();
  },
)
```

### 4. Dispose controllers

```dart
class MyWidget extends StatefulWidget {
  @override
  State<MyWidget> createState() => _MyWidgetState();
}

class _MyWidgetState extends State<MyWidget> {
  late TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }
}
```

## Testing

### Unit Tests

```dart
void main() {
  test('Pantry adds item correctly', () async {
    final notifier = PantryNotifier();
    final item = GroceryItem(/* ... */);
    
    await notifier.addItem(item);
    
    expect(notifier.state.length, 1);
    expect(notifier.state.first.name, item.name);
  });
}
```

### Widget Tests

```dart
void main() {
  testWidgets('Scan screen shows camera', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(home: ScanScreen()),
      ),
    );
    
    expect(find.byType(CameraPreview), findsOneWidget);
  });
}
```

## Debugging

### Enable debug mode

```dart
// Add to main.dart
void main() {
  debugPrint('App starting...');
  runApp(MyApp());
}
```

### Flutter DevTools

```bash
flutter pub global activate devtools
flutter pub global run devtools
```

### Debug ML Kit

```dart
try {
  final result = await _detectionService.detectItem(image);
  debugPrint('Detection result: ${result?.primaryPrediction}');
} catch (e, stackTrace) {
  debugPrint('Error: $e');
  debugPrint('Stack trace: $stackTrace');
}
```

## Code Style

### Naming Conventions

- Classes: `PascalCase`
- Variables: `camelCase`
- Constants: `camelCase` (not UPPER_CASE)
- Private: `_leadingUnderscore`

### File Organization

```dart
// 1. Imports - grouped by source
import 'package:flutter/material.dart';

import 'package:provider/provider.dart';

import '../models/my_model.dart';
import '../widgets/my_widget.dart';

// 2. Class definition
class MyClass {
  // 3. Fields
  final String name;
  
  // 4. Constructor
  MyClass({required this.name});
  
  // 5. Methods
  void doSomething() {}
}
```

## Common Patterns

### Loading States

```dart
class LoadingWidget extends ConsumerWidget {
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final asyncValue = ref.watch(myAsyncProvider);
    
    return asyncValue.when(
      data: (data) => DataWidget(data),
      loading: () => CircularProgressIndicator(),
      error: (error, stack) => ErrorWidget(error),
    );
  }
}
```

### Bottom Sheets

```dart
showModalBottomSheet(
  context: context,
  isScrollControlled: true,
  backgroundColor: Colors.transparent,
  builder: (context) => MyBottomSheet(),
);
```

### Haptic Feedback

```dart
if (await Vibration.hasVibrator() ?? false) {
  Vibration.vibrate(duration: 50);
}
```

## Deployment

### iOS TestFlight

1. Build release: `flutter build ios --release`
2. Open in Xcode
3. Archive and upload to App Store Connect
4. Submit for TestFlight review

### Android Internal Testing

1. Build bundle: `flutter build appbundle`
2. Upload to Google Play Console
3. Create internal testing release
4. Add testers

## Resources

- [Flutter Docs](https://flutter.dev/docs)
- [Riverpod Docs](https://riverpod.dev)
- [Hive Docs](https://docs.hivedb.dev)
- [ML Kit Docs](https://developers.google.com/ml-kit)

---

**Happy Developing! 🚀**
