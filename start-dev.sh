#!/bin/bash

# ScAN - Quick Start Script
# This script helps you start both backend and frontend

echo "🚀 ScAN - Starting Development Environment"
echo "=========================================="

# Check if we're in the right directory
if [ ! -d "backend" ] || [ ! -d "frontend" ]; then
    echo "❌ Error: Please run this script from the ScAN root directory"
    exit 1
fi

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check prerequisites
echo ""
echo "📋 Checking prerequisites..."

if ! command_exists node; then
    echo "❌ Node.js is not installed. Please install Node.js v18 or higher."
    exit 1
fi
echo "✅ Node.js: $(node --version)"

if ! command_exists pnpm; then
    echo "❌ pnpm is not installed. Installing pnpm..."
    npm install -g pnpm
fi
echo "✅ pnpm: $(pnpm --version)"

if ! command_exists flutter; then
    echo "❌ Flutter is not installed. Please install Flutter SDK."
    exit 1
fi
echo "✅ Flutter: $(flutter --version | head -n 1)"

if ! command_exists psql; then
    echo "⚠️  Warning: PostgreSQL is not installed or not in PATH."
    echo "   Make sure PostgreSQL is running for the backend to work."
fi

# Check if .env exists in backend
if [ ! -f "backend/.env" ]; then
    echo ""
    echo "⚠️  Warning: backend/.env file not found!"
    echo "   Creating a sample .env file..."
    cat > backend/.env << 'EOF'
# Database Configuration
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/scan_db"

# JWT Configuration
JWT_SECRET="your-secret-key-change-this-in-production"
JWT_EXPIRATION="7d"

# Server Configuration
PORT=3000
NODE_ENV=development

# Google Cloud Vision API (optional)
# GOOGLE_CLOUD_PROJECT_ID="your-project-id"
# GOOGLE_APPLICATION_CREDENTIALS="path/to/service-account-key.json"

# OpenAI API (optional)
# OPENAI_API_KEY="your-openai-api-key"
EOF
    echo "   ✅ Sample .env file created. Please update it with your credentials."
fi

# Start backend
echo ""
echo "🔧 Starting Backend..."
cd backend

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo "   Installing backend dependencies..."
    pnpm install
fi

# Setup database if needed
echo "   Setting up database..."
npx prisma generate > /dev/null 2>&1
npx prisma migrate dev --name init > /dev/null 2>&1 || echo "   Database already initialized"

# Start backend in background
echo "   Starting NestJS server..."
pnpm run start:dev > ../backend.log 2>&1 &
BACKEND_PID=$!
echo "   ✅ Backend started (PID: $BACKEND_PID)"
echo "   📝 Logs: backend.log"

cd ..

# Start frontend
echo ""
echo "📱 Starting Frontend..."
cd frontend

# Install dependencies if needed
if [ ! -d ".dart_tool" ]; then
    echo "   Installing frontend dependencies..."
    flutter pub get
fi

# Get local IP address
LOCAL_IP=$(ipconfig getifaddr en0 2>/dev/null || hostname -I 2>/dev/null | awk '{print $1}')

echo ""
echo "✅ Setup Complete!"
echo "=========================================="
echo "🌐 Backend running at: http://localhost:3000"
echo "📱 To run the frontend:"
echo ""
echo "   cd frontend"
echo "   flutter run"
echo ""
echo "📝 API Configuration:"
echo "   - iOS Simulator:      http://localhost:3000"
echo "   - Android Emulator:   http://10.0.2.2:3000"
echo "   - Real Device:        http://$LOCAL_IP:3000"
echo ""
echo "   Update lib/core/config/app_config.dart with the appropriate URL"
echo ""
echo "📚 For detailed integration guide, see: INTEGRATION_GUIDE.md"
echo ""
echo "To stop the backend: kill $BACKEND_PID"
echo "=========================================="

# Save PID for cleanup
echo $BACKEND_PID > .backend.pid

# Wait for user input
echo ""
echo "Press Ctrl+C to stop the backend server..."
trap "kill $BACKEND_PID 2>/dev/null; rm -f .backend.pid; echo ''; echo '✅ Backend stopped'; exit" INT TERM

wait $BACKEND_PID
