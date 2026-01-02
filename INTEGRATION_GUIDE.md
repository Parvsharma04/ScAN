# ScAN - Frontend & Backend Integration Guide

This guide explains how the Flutter frontend and NestJS backend are integrated and how to run them together.

## Architecture Overview

### Backend (NestJS)
- **Framework**: NestJS with TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT tokens
- **Port**: 3000 (default)
- **Key Features**:
  - User authentication (register/login)
  - Barcode and image scanning
  - Pantry management (CRUD operations)
  - AI-powered recipe generation

### Frontend (Flutter)
- **Framework**: Flutter with Dart
- **State Management**: Riverpod
- **Local Storage**: Hive (offline support) + Flutter Secure Storage (tokens)
- **Key Features**:
  - User authentication with JWT
  - Camera scanning with ML Kit
  - Offline-first architecture
  - Recipe recommendations

## API Endpoints

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login and get JWT token
- `GET /auth/me` - Get current user info

### Scanning
- `POST /scan/barcode` - Scan product by barcode
- `POST /scan/image` - Scan product by image

### Pantry Management
- `POST /scan/pantry/add` - Add item to pantry
- `GET /scan/pantry` - Get all pantry items
- `PATCH /scan/pantry/:id` - Update pantry item
- `DELETE /scan/pantry/:id` - Remove pantry item

### Recipes
- `POST /recipes/generate` - Generate recipes based on pantry
- `GET /recipes/cache-stats` - Get cache statistics

## Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- pnpm (package manager)
- PostgreSQL database
- Flutter SDK (v3.0 or higher)
- Android Studio / Xcode

### Backend Setup

1. **Navigate to backend directory**:
   ```bash
   cd backend
   ```

2. **Install dependencies**:
   ```bash
   pnpm install
   ```

3. **Configure environment variables**:
   Create a `.env` file in the backend directory:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/scan_db"
   JWT_SECRET="your-secret-key-here"
   JWT_EXPIRATION="7d"
   PORT=3000
   NODE_ENV=development
   
   # Google Cloud Vision API (for image scanning)
   GOOGLE_CLOUD_PROJECT_ID="your-project-id"
   GOOGLE_APPLICATION_CREDENTIALS="path/to/service-account-key.json"
   
   # OpenAI API (for recipe generation)
   OPENAI_API_KEY="your-openai-api-key"
   ```

4. **Setup database**:
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```

5. **Start the backend**:
   ```bash
   pnpm run start:dev
   ```

   The backend will run on `http://localhost:3000`

### Frontend Setup

1. **Navigate to frontend directory**:
   ```bash
   cd frontend
   ```

2. **Install dependencies**:
   ```bash
   flutter pub get
   ```

3. **Configure API URL**:
   
   Edit `lib/core/config/app_config.dart` and set the appropriate API URL:
   
   - **Android Emulator**: `http://10.0.2.2:3000`
   - **iOS Simulator**: `http://localhost:3000`
   - **Real Device**: `http://YOUR_LOCAL_IP:3000` (e.g., `http://192.168.1.100:3000`)

   To find your local IP:
   - macOS: `ipconfig getifaddr en0`
   - Windows: `ipconfig` (look for IPv4 Address)
   - Linux: `hostname -I`

4. **Run the app**:
   ```bash
   flutter run
   ```

## Key Integration Points

### 1. Authentication Flow

```
Frontend (Flutter) → Backend (NestJS)
├─ User registers/logs in
├─ Backend returns JWT token
├─ Frontend stores token in FlutterSecureStorage
└─ Frontend includes token in all API requests via Authorization header
```

**Frontend Implementation**:
- `lib/providers/auth_provider.dart` - Authentication state management
- `lib/services/api_service.dart` - API calls with JWT token
- `lib/screens/login_screen.dart` - Login UI
- `lib/screens/register_screen.dart` - Registration UI

**Backend Implementation**:
- `src/auth/auth.controller.ts` - Auth endpoints
- `src/auth/jwt.strategy.ts` - JWT validation
- `src/auth/jwt-auth.guard.ts` - Route protection

### 2. Scanning Flow

```
Frontend → Backend
├─ Camera captures image
├─ ML Kit processes locally (barcode/text)
├─ Sends to backend for product identification
├─ Backend uses Google Vision API
└─ Returns product details
```

**Frontend Implementation**:
- `lib/services/detection_service.dart` - Local ML Kit processing
- `lib/services/api_service.dart` - Backend scanning API calls
- `lib/screens/scan_screen.dart` - Camera UI

**Backend Implementation**:
- `src/scan/scan.controller.ts` - Scan endpoints
- `src/scan/barcode.service.ts` - Barcode processing
- `src/scan/image.service.ts` - Image analysis with Google Vision

### 3. Pantry Management Flow

```
Frontend → Backend → Database
├─ User adds/updates/removes items
├─ Frontend syncs with backend API
├─ Backend stores in PostgreSQL
├─ Frontend caches locally in Hive (offline support)
└─ Auto-sync on app startup
```

**Frontend Implementation**:
- `lib/providers/pantry_provider.dart` - Pantry state + API sync
- `lib/models/grocery_item.dart` - Data model with JSON serialization
- `lib/screens/pantry_screen.dart` - Pantry UI

**Backend Implementation**:
- `src/scan/scan.service.ts` - Pantry business logic
- `prisma/schema.prisma` - Database schema

### 4. Recipe Generation Flow

```
Frontend → Backend → AI Service
├─ User requests recipes
├─ Backend checks cache
├─ If not cached, calls OpenAI API
├─ Generates recipes based on pantry items
└─ Returns and caches results
```

**Frontend Implementation**:
- `lib/providers/recipe_provider.dart` - Recipe state management
- `lib/models/recipe.dart` - Recipe data model
- `lib/screens/recipe_screen.dart` - Recipe UI

**Backend Implementation**:
- `src/recipe/recipe.controller.ts` - Recipe endpoints
- `src/recipe/recipe-llm.service.ts` - OpenAI integration
- `src/recipe/recipe-cache.service.ts` - Caching logic

## Offline Support

The Flutter app implements offline-first architecture:

1. **Local Storage**: Hive stores pantry items locally
2. **Sync Strategy**: 
   - Changes attempt to sync with backend immediately
   - If offline, changes are stored locally
   - On reconnection, local changes sync to backend
3. **Authentication**: JWT tokens stored in secure storage persist across sessions

## Development Workflow

### Running Both Together

1. **Terminal 1 - Backend**:
   ```bash
   cd backend
   pnpm run start:dev
   ```

2. **Terminal 2 - Frontend**:
   ```bash
   cd frontend
   flutter run
   ```

3. **Testing**:
   - Register a new user in the app
   - Test scanning functionality
   - Add items to pantry
   - Generate recipes

### Debugging Tips

1. **Check backend logs** in Terminal 1 for API errors
2. **Use Flutter DevTools** for frontend debugging
3. **Check network calls** with Charles Proxy or similar
4. **Verify JWT tokens** are being sent correctly

### Common Issues

**Issue**: "Connection refused" error
- **Solution**: Make sure backend is running and API URL is correct for your device type

**Issue**: "Unauthorized" errors
- **Solution**: Check if JWT token is valid and not expired. Try logging out and back in.

**Issue**: "CORS errors"
- **Solution**: Backend has CORS enabled by default, but verify in `src/main.ts`

**Issue**: Database connection errors
- **Solution**: Verify PostgreSQL is running and DATABASE_URL is correct in `.env`

## Security Considerations

1. **JWT Tokens**: Stored in FlutterSecureStorage (encrypted on device)
2. **API Keys**: Never commit API keys to git. Use environment variables.
3. **HTTPS**: Use HTTPS in production for all API calls
4. **Password Validation**: Backend validates password strength
5. **Input Sanitization**: Backend uses class-validator for DTO validation

## Production Deployment

### Backend
1. Deploy to cloud platform (Heroku, AWS, Google Cloud, etc.)
2. Use production PostgreSQL database
3. Set environment variables securely
4. Enable HTTPS
5. Update CORS settings for production domain

### Frontend
1. Update `AppConfig.apiBaseUrl` to production backend URL
2. Build release version:
   ```bash
   flutter build apk --release  # Android
   flutter build ios --release   # iOS
   ```
3. Submit to Google Play Store / Apple App Store

## API Testing

Use the included Postman collection:
- `backend/ScAN_API.postman_collection.json`

Import this into Postman to test all API endpoints.

## Support

For issues or questions:
1. Check backend logs for API errors
2. Check Flutter console for frontend errors
3. Review this integration guide
4. Check individual README files in backend and frontend directories

## License

MIT License - See LICENSE file for details
