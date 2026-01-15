# Product Recommendation Integration Plan

## Overview

This document outlines the plan to implement product recommendations from quick commerce platforms (Swiggy Instamart, Flipkart Minutes, Blinkit, Zepto) in the ScAN app.

---

## Current App Status ✅

### Backend Status
- ✅ NestJS backend with TypeScript
- ✅ Prisma ORM with SQLite (dev) / PostgreSQL (prod)
- ✅ JWT authentication system
- ✅ Barcode & Image scanning services
- ✅ Pantry management (CRUD)
- ✅ Recipe generation with LLM (Groq/Gemini)
- ✅ Recipe caching system
- ✅ Environment configuration (.env exists)

### Frontend Status
- ✅ Flutter app with Riverpod state management
- ✅ Camera scanning with ML Kit
- ✅ Offline-first architecture (Hive)
- ✅ Recipe screen with availability tracking
- ✅ Basic deep linking to Zepto/Blinkit/Swiggy (URL only)
- ✅ API service configured

### What's Ready to Run
1. Backend: `cd backend && pnpm install && pnpm run start:dev`
2. Frontend: `cd frontend && flutter pub get && flutter run`
3. Quick start: `./start-dev.sh`

### What Needs Configuration
1. Set `LLM_PROVIDER` and API key in `backend/.env` (GROQ_API_KEY or GEMINI_API_KEY)
2. Update `frontend/lib/core/config/app_config.dart` with correct API URL for your device

---

## Product Recommendation Feature Plan

### Phase 1: Backend API Integration (Week 1-2)

#### 1.1 Create Product Recommendation Service

**Path**: `backend/src/recommendation/`

**Files to Create**:
- `recommendation.module.ts` - NestJS module
- `recommendation.controller.ts` - API endpoints
- `recommendation.service.ts` - Business logic
- `adapters/` - Platform-specific adapters
  - `swiggy-instamart.adapter.ts`
  - `blinkit.adapter.ts`
  - `zepto.adapter.ts`
  - `flipkart-minutes.adapter.ts`
- `dtos/recommendation.dto.ts` - Data transfer objects

**API Endpoints**:
```
POST /recommendations/search
  - Input: { ingredientName, quantity, unit, location? }
  - Output: { products: [...], platforms: [...] }

GET /recommendations/compare/:ingredientId
  - Compare prices across platforms

POST /recommendations/best-deals
  - Input: { ingredients: [...], location? }
  - Output: Best platform recommendations for shopping list
```

#### 1.2 Platform Integration Challenges & Solutions

| Platform | API Status | Integration Approach |
|----------|------------|---------------------|
| **Swiggy Instamart** | No public API | Web scraping / Partner API request |
| **Blinkit** | No public API | Web scraping / Partner API request |
| **Zepto** | No public API | Web scraping / Partner API request |
| **Flipkart Minutes** | Flipkart API (limited) | Affiliate API if available |

**Recommended Approach**:
1. **Short-term**: Deep link with search query (current implementation)
2. **Medium-term**: Web scraping with caching (legal review needed)
3. **Long-term**: Official API partnerships

#### 1.3 Database Schema Updates

**Path**: `backend/prisma/schema.prisma`

```prisma
model ProductListing {
  id              String   @id @default(cuid())
  ingredientName  String   // normalized name
  platform        String   // "swiggy", "blinkit", "zepto", "flipkart"
  productName     String
  price           Float
  unit            String
  imageUrl        String?
  productUrl      String
  inStock         Boolean  @default(true)
  lastUpdated     DateTime @default(now())
  
  @@index([ingredientName, platform])
  @@map("product_listings")
}

model PriceHistory {
  id              String   @id @default(cuid())
  productListingId String
  price           Float
  recordedAt      DateTime @default(now())
  
  @@index([productListingId])
  @@map("price_history")
}
```

### Phase 2: Frontend Integration (Week 2-3)

#### 2.1 Create Recommendation Service

**Path**: `frontend/lib/services/recommendation_service.dart`

```dart
class RecommendationService {
  Future<List<ProductRecommendation>> searchProduct(String ingredientName);
  Future<List<PlatformComparison>> comparePrices(List<String> ingredients);
  Future<void> openInPlatform(String platform, String productUrl);
}
```

#### 2.2 Create Recommendation Models

**Path**: `frontend/lib/models/product_recommendation.dart`

```dart
class ProductRecommendation {
  final String platform;
  final String productName;
  final double price;
  final String unit;
  final String? imageUrl;
  final String productUrl;
  final bool inStock;
  final String deepLink;
}
```

#### 2.3 Update Recipe Screen

**Path**: `frontend/lib/screens/recipe_screen.dart`

**Enhancements**:
- Replace generic deep links with product-specific links
- Show price comparisons for missing ingredients
- Add "Best Deal" badge
- Show estimated total cost per platform

#### 2.4 Create Product Comparison Widget

**Path**: `frontend/lib/widgets/product_comparison_sheet.dart`

- Modal bottom sheet showing prices across platforms
- Quick add to cart functionality (deep link)
- Price history graph (optional)

### Phase 3: Deep Linking Implementation (Week 3)

#### 3.1 Platform Deep Link Formats

| Platform | Deep Link Format |
|----------|------------------|
| **Swiggy Instamart** | `swiggy://instamart/search?q={query}` |
| **Blinkit** | `blinkit://search?q={query}` |
| **Zepto** | `zepto://search?q={query}` |
| **Flipkart** | `flipkart://search?q={query}&category=grocery` |

**Fallback**: If app not installed, open web URL

#### 3.2 Implementation in Flutter

**Path**: `frontend/lib/services/deep_link_service.dart`

```dart
class DeepLinkService {
  static const Map<String, DeepLinkConfig> platforms = {
    'swiggy': DeepLinkConfig(
      appScheme: 'swiggy://instamart/search?q=',
      webUrl: 'https://www.swiggy.com/instamart/search?query=',
      packageName: 'in.swiggy.android',
      appStoreId: '989540920',
    ),
    'blinkit': DeepLinkConfig(
      appScheme: 'blinkit://search?q=',
      webUrl: 'https://blinkit.com/s?q=',
      packageName: 'com.grofers.customerapp',
      appStoreId: '1063190125',
    ),
    // ... etc
  };
  
  Future<void> openPlatformSearch(String platform, String query);
  Future<bool> isPlatformInstalled(String platform);
}
```

### Phase 4: Advanced Features (Week 4+)

#### 4.1 Smart Shopping List
- Generate optimized shopping list from recipe missing ingredients
- Recommend best platform based on:
  - Price
  - Delivery time
  - Items in stock

#### 4.2 Price Alerts
- Notify when ingredient price drops
- Track price history

#### 4.3 Order History Integration
- Track what was ordered from which platform
- Auto-populate pantry after order delivery

---

## Implementation Priority

### MVP (Minimum Viable Product)
1. ✅ Basic deep linking (already implemented)
2. 🔲 Product-specific search deep links
3. 🔲 Platform app detection (installed vs web)

### Version 1.1
4. 🔲 Backend product search API
5. 🔲 Price comparison UI
6. 🔲 Best platform recommendation

### Version 1.2
7. 🔲 Web scraping adapters
8. 🔲 Price caching
9. 🔲 Smart shopping list

### Version 2.0
10. 🔲 Official API integrations
11. 🔲 Price alerts
12. 🔲 Order tracking

---

## Technical Requirements

### Backend
- Node.js 18+
- pnpm package manager
- PostgreSQL (production)
- Redis (optional, for caching)

### Frontend
- Flutter 3.0+
- url_launcher package (✅ already installed)
- android_intent_plus (for Android deep links)
- device_apps (for app detection)

### New Dependencies to Add

**Backend** (`backend/package.json`):
```json
{
  "puppeteer": "^21.0.0",  // For web scraping (if needed)
  "cheerio": "^1.0.0",     // HTML parsing
  "ioredis": "^5.0.0"      // Redis client (optional)
}
```

**Frontend** (`frontend/pubspec.yaml`):
```yaml
dependencies:
  android_intent_plus: ^4.0.3
  device_apps: ^2.2.0
  cached_network_image: ^3.3.1
```

---

## Legal Considerations

⚠️ **Important**: Before implementing web scraping:
1. Review each platform's Terms of Service
2. Respect robots.txt
3. Implement rate limiting
4. Consider affiliate partnerships instead

**Recommended**: Reach out to platforms for official API access or affiliate partnerships.

---

## Files to Create/Modify Summary

### Backend (New Files)
```
backend/src/recommendation/
├── recommendation.module.ts
├── recommendation.controller.ts
├── recommendation.service.ts
├── adapters/
│   ├── base.adapter.ts
│   ├── swiggy-instamart.adapter.ts
│   ├── blinkit.adapter.ts
│   ├── zepto.adapter.ts
│   └── flipkart-minutes.adapter.ts
└── dtos/
    └── recommendation.dto.ts
```

### Backend (Modify)
- `backend/src/app.module.ts` - Add RecommendationModule
- `backend/prisma/schema.prisma` - Add ProductListing, PriceHistory

### Frontend (New Files)
```
frontend/lib/
├── services/
│   ├── recommendation_service.dart
│   └── deep_link_service.dart
├── models/
│   └── product_recommendation.dart
├── providers/
│   └── recommendation_provider.dart
└── widgets/
    ├── product_comparison_sheet.dart
    └── platform_selector.dart
```

### Frontend (Modify)
- `frontend/lib/screens/recipe_screen.dart` - Enhanced ordering
- `frontend/pubspec.yaml` - New dependencies

---

## Next Steps

1. **Immediate**: Test current app setup works
2. **This Week**: Implement enhanced deep linking with search queries
3. **Next Week**: Build backend recommendation service structure
4. **Week 3**: Connect frontend to new backend APIs
5. **Week 4**: Add price comparison and smart features

---

## Questions to Resolve

1. Will you pursue official API partnerships with these platforms?
2. What is the target market/location for pricing?
3. Should we support all 4 platforms or start with a subset?
4. What's the budget for API costs (if using paid APIs)?
