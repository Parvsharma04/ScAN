#!/bin/bash

# Grocery Scan App - Setup Script
# This script sets up the Flutter project and runs it

set -e

echo "🛒 Grocery Scan App - Setup & Run"
echo "=================================="
echo ""

# Check if Flutter is installed
if ! command -v flutter &> /dev/null; then
    echo "❌ Flutter is not installed. Please install Flutter first."
    echo "Visit: https://flutter.dev/docs/get-started/install"
    exit 1
fi

echo "✅ Flutter is installed"
flutter --version
echo ""

# Clean any previous builds
echo "🧹 Cleaning previous builds..."
flutter clean

# Get dependencies
echo "📦 Getting dependencies..."
flutter pub get

# Generate Hive adapters
echo "🔨 Generating Hive adapters..."
flutter pub run build_runner build --delete-conflicting-outputs

# Check for iOS setup (macOS only)
if [[ "$OSTYPE" == "darwin"* ]]; then
    echo "🍎 Setting up iOS..."
    cd ios
    if command -v pod &> /dev/null; then
        pod install
        echo "✅ iOS setup complete"
    else
        echo "⚠️  CocoaPods not found. Install with: sudo gem install cocoapods"
    fi
    cd ..
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "Choose how to run the app:"
echo "1) iOS Simulator"
echo "2) Android Emulator"
echo "3) List all devices"
echo "4) Exit"
echo ""

read -p "Enter your choice (1-4): " choice

case $choice in
    1)
        echo "🚀 Running on iOS Simulator..."
        flutter run -d ios
        ;;
    2)
        echo "🚀 Running on Android Emulator..."
        flutter run -d android
        ;;
    3)
        echo "📱 Available devices:"
        flutter devices
        echo ""
        read -p "Enter device ID: " device_id
        flutter run -d "$device_id"
        ;;
    4)
        echo "👋 Goodbye!"
        exit 0
        ;;
    *)
        echo "❌ Invalid choice"
        exit 1
        ;;
esac
