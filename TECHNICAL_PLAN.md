# ScAN - Technical Implementation Plan

**Version:** 1.0  
**Last Updated:** February 2026  
**Status:** Pre-Funding Phase

---

## 📋 Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Phase-wise Implementation](#phase-wise-implementation)
3. [Technical Stack](#technical-stack)
4. [API & Integration Requirements](#api--integration-requirements)
5. [Infrastructure & DevOps](#infrastructure--devops)
6. [Team & Resources](#team--resources)
7. [Cost Estimates](#cost-estimates)
8. [Timeline](#timeline)

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                                 │
├─────────────────────────────────────────────────────────────────────┤
│  React Native (Expo)  │  Flutter (Backup)  │  Web App (Future)      │
└───────────────────────┴────────────────────┴────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         API GATEWAY                                  │
├─────────────────────────────────────────────────────────────────────┤
│  NestJS Backend  │  Rate Limiting  │  Auth (JWT)  │  Load Balancer  │
└──────────────────┴─────────────────┴──────────────┴─────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
┌───────────────┐      ┌───────────────┐      ┌───────────────┐
│  CORE SERVICES│      │  AI SERVICES  │      │  INTEGRATIONS │
├───────────────┤      ├───────────────┤      ├───────────────┤
│ • Auth        │      │ • Recipe LLM  │      │ • Blinkit API │
│ • Pantry      │      │ • Image Recog │      │ • Zepto API   │
│ • Recipes     │      │ • Barcode     │      │ • Payment     │
│ • Shopping    │      │ • NLP/Voice   │      │ • Analytics   │
│ • User Prefs  │      │ • Meal Plan   │      │ • Ads SDK     │
└───────────────┘      └───────────────┘      └───────────────┘
        │                       │                       │
        └───────────────────────┼───────────────────────┘
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         DATA LAYER                                   │
├─────────────────────────────────────────────────────────────────────┤
│  PostgreSQL   │  Redis Cache  │  S3/CloudStorage  │  Elasticsearch  │
└───────────────┴───────────────┴───────────────────┴─────────────────┘
```

---

## 🚀 Phase-wise Implementation

### PHASE 1: MVP Enhancement (Weeks 1-6)
**Goal:** Polish existing features + add core monetization hooks

#### 1.1 Onboarding Flow Enhancement
```
Files to modify:
├── frontend/app/onboarding.tsx (expand screens)
├── backend/src/auth/dto/register.dto.ts (add new fields)
├── backend/prisma/schema.prisma (User model updates)
└── frontend/src/stores/user-store.ts (state management)
```

**Database Schema Updates:**
```prisma
model User {
  // Existing fields...
  
  // New onboarding fields
  ethnicity         String?   // "indian", "asian", "western", etc.
  dietType          String?   // "vegetarian", "vegan", "non-veg", "pescatarian"
  allergies         Json      @default("[]")
  healthGoals       Json      @default("[]")  // ["weight-loss", "muscle-gain"]
  cookingSkill      String?   // "beginner", "intermediate", "advanced"
  householdSize     Int       @default(1)
  budgetPreference  String?   // "budget", "moderate", "premium"
  preferredCuisines Json      @default("[]")
  maxCookTime       Int?      // minutes
  onboardingComplete Boolean  @default(false)
}
```

**Implementation Tasks:**
- [ ] Design multi-step onboarding UI (5-6 screens)
- [ ] Create preference selection components
- [ ] API endpoint for saving preferences
- [ ] Skip option with smart defaults
- [ ] Progress indicator

**Estimated Effort:** 2 developers × 1 week

---

#### 1.2 Recipe Favorites & Sharing

**New Database Tables:**
```prisma
model RecipeFavorite {
  id        String   @id @default(cuid())
  userId    String
  recipeId  String
  recipe    RecipeCache @relation(fields: [recipeId], references: [id])
  user      User        @relation(fields: [userId], references: [id])
  createdAt DateTime @default(now())
  
  @@unique([userId, recipeId])
  @@map("recipe_favorites")
}

model RecipeShare {
  id          String   @id @default(cuid())
  recipeId    String
  sharedBy    String
  shareToken  String   @unique  // For deep links
  platform    String?  // "whatsapp", "instagram", "link"
  clickCount  Int      @default(0)
  createdAt   DateTime @default(now())
  expiresAt   DateTime?
  
  @@map("recipe_shares")
}
```

**API Endpoints:**
```typescript
// New endpoints to add in recipe.controller.ts
POST   /recipes/:id/favorite      // Add to favorites
DELETE /recipes/:id/favorite      // Remove from favorites
GET    /recipes/favorites         // Get user's favorites
POST   /recipes/:id/share         // Generate share link
GET    /recipes/shared/:token     // Access shared recipe
```

**Frontend Components:**
```
frontend/app/components/
├── recipe/
│   ├── FavoriteButton.tsx       // Heart icon toggle
│   ├── ShareModal.tsx           // Share options sheet
│   ├── RecipeCard.tsx           // Updated with actions
│   └── SharePreview.tsx         // Social preview card
```

**Deep Linking Setup:**
```typescript
// app.json - Expo deep linking config
{
  "expo": {
    "scheme": "scan-app",
    "android": {
      "intentFilters": [{
        "action": "VIEW",
        "data": [{ "scheme": "https", "host": "scan.app", "pathPrefix": "/recipe" }]
      }]
    }
  }
}
```

**Estimated Effort:** 1 developer × 1.5 weeks

---

#### 1.3 Swipe-Based Recipe Discovery (Tinder UI)

**New Components:**
```
frontend/app/components/
├── swipe/
│   ├── SwipeCard.tsx            // Individual recipe card
│   ├── SwipeDeck.tsx            // Card stack manager
│   ├── SwipeActions.tsx         // Like/Dislike/Save buttons
│   └── MatchAnimation.tsx       // Success animation
```

**Backend - Preference Learning:**
```prisma
model RecipeInteraction {
  id        String   @id @default(cuid())
  userId    String
  recipeId  String
  action    String   // "like", "dislike", "skip", "save"
  duration  Int?     // Time spent viewing (seconds)
  createdAt DateTime @default(now())
  
  @@index([userId, action])
  @@map("recipe_interactions")
}
```

**Recommendation Algorithm (Simple v1):**
```typescript
// backend/src/recipe/recommendation.service.ts
@Injectable()
export class RecipeRecommendationService {
  async getRecommendations(userId: string, limit: number = 10) {
    // 1. Get user preferences from profile
    // 2. Get liked recipe tags/cuisines
    // 3. Exclude already seen recipes
    // 4. Score by: cuisine match + difficulty match + time match
    // 5. Add some randomness for discovery
    return rankedRecipes;
  }
}
```

**Libraries Needed:**
```json
{
  "react-native-deck-swiper": "^2.0.0",
  "react-native-reanimated": "^3.x",
  "react-native-gesture-handler": "^2.x"
}
```

**Estimated Effort:** 2 developers × 2 weeks

---

#### 1.4 Multi-Item Batch Scanning

**Approach 1: Sequential Multi-Scan**
```typescript
// Scan multiple barcodes in one session
interface BatchScanResult {
  items: Array<{
    barcode: string;
    product: ProductInfo;
    quantity: number;
  }>;
  failedScans: string[];
}
```

**Approach 2: Image-Based Multi-Detection**
```typescript
// Use ML model to detect multiple products in single image
// Requires: Custom ML model or Google Cloud Vision API

// backend/src/scan/batch-image.service.ts
@Injectable()
export class BatchImageService {
  async detectMultipleItems(imageBase64: string): Promise<DetectedItem[]> {
    // 1. Send to Google Cloud Vision / AWS Rekognition
    // 2. Get bounding boxes + labels
    // 3. Match labels to product database
    // 4. Return detected items with confidence scores
  }
}
```

**UI Flow:**
```
frontend/app/(tabs)/scan.tsx
├── Camera view with multi-target overlay
├── Detected items list (real-time)
├── "Add All" button
├── Individual item edit before adding
└── Batch confirmation screen
```

**Estimated Effort:** 2 developers × 2 weeks

---

#### 1.5 Image Recognition (Beyond Barcode)

**Option A: Google Cloud Vision API (Recommended for MVP)**
```typescript
// backend/src/scan/image-recognition.service.ts
import vision from '@google-cloud/vision';

@Injectable()
export class ImageRecognitionService {
  private client = new vision.ImageAnnotatorClient();
  
  async recognizeProduct(imageBase64: string): Promise<RecognitionResult> {
    const [result] = await this.client.labelDetection({
      image: { content: imageBase64 }
    });
    
    const labels = result.labelAnnotations;
    // Map labels to ingredient database
    return this.mapToIngredient(labels);
  }
  
  async recognizeText(imageBase64: string): Promise<string[]> {
    // For reading product names from packaging
    const [result] = await this.client.textDetection({
      image: { content: imageBase64 }
    });
    return result.textAnnotations.map(t => t.description);
  }
}
```

**Option B: On-Device ML (TensorFlow Lite)**
```typescript
// For offline capability - React Native
import { loadModel, predict } from 'react-native-tensorflow';

// Custom trained model for grocery items
const model = await loadModel('grocery_classifier.tflite');
const predictions = await predict(model, imageData);
```

**Cost Comparison:**
| Solution | Cost | Accuracy | Offline |
|----------|------|----------|---------|
| Google Cloud Vision | $1.50/1000 images | 95%+ | No |
| AWS Rekognition | $1.00/1000 images | 90%+ | No |
| Custom TFLite | One-time training | 80-90% | Yes |

**Estimated Effort:** 1 developer × 2 weeks

---

### PHASE 2: Shopping & Commerce Integration (Weeks 7-12)
**Goal:** Enable monetization through quick commerce

#### 2.1 Shopping List Management

**Database Schema:**
```prisma
model ShoppingList {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  name      String   @default("My List")
  isActive  Boolean  @default(true)
  items     ShoppingItem[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@map("shopping_lists")
}

model ShoppingItem {
  id             String       @id @default(cuid())
  listId         String
  list           ShoppingList @relation(fields: [listId], references: [id])
  ingredientName String
  quantity       Float?
  unit           String?
  isPurchased    Boolean      @default(false)
  sourceRecipeId String?      // Which recipe needed this
  priority       String?      // "high", "medium", "low"
  estimatedPrice Float?
  affiliateLink  String?      // Deep link to commerce platform
  createdAt      DateTime     @default(now())
  
  @@map("shopping_items")
}
```

**API Endpoints:**
```typescript
// shopping.controller.ts
GET    /shopping/lists              // Get all lists
POST   /shopping/lists              // Create new list
GET    /shopping/lists/:id          // Get specific list
PUT    /shopping/lists/:id          // Update list
DELETE /shopping/lists/:id          // Delete list
POST   /shopping/lists/:id/items    // Add item
PUT    /shopping/items/:id          // Update item (mark purchased)
DELETE /shopping/items/:id          // Remove item

// Auto-generation endpoints
POST   /shopping/from-recipe/:id    // Generate list from recipe
POST   /shopping/from-pantry-low    // Add low-stock items
```

**Estimated Effort:** 1 developer × 1.5 weeks

---

#### 2.2 Quick Commerce Integration

**Affiliate Partner APIs:**

| Platform | API Availability | Commission | Integration |
|----------|------------------|------------|-------------|
| Blinkit | Partner Program | 5-8% | Deep Links |
| Zepto | Affiliate API | 4-6% | Deep Links |
| BigBasket | Affiliate | 3-5% | Deep Links |
| Amazon Fresh | Associates | 1-3% | Product API |
| Instamart | Partner | 5-7% | Deep Links |

**Deep Link Structure:**
```typescript
// backend/src/commerce/affiliate.service.ts
@Injectable()
export class AffiliateService {
  private readonly AFFILIATE_CODES = {
    blinkit: 'SCAN_APP_2026',
    zepto: 'scan-affiliate-123',
    bigbasket: 'bb_scan_partner',
  };

  generateDeepLink(platform: string, searchQuery: string): string {
    const encodedQuery = encodeURIComponent(searchQuery);
    
    switch (platform) {
      case 'blinkit':
        return `https://blinkit.com/search?q=${encodedQuery}&ref=${this.AFFILIATE_CODES.blinkit}`;
      case 'zepto':
        return `https://www.zeptonow.com/search?query=${encodedQuery}&utm_source=scan_app`;
      case 'bigbasket':
        return `https://www.bigbasket.com/ps/?q=${encodedQuery}&ref=${this.AFFILIATE_CODES.bigbasket}`;
      default:
        return `https://www.google.com/search?q=buy+${encodedQuery}`;
    }
  }
  
  async trackClick(userId: string, platform: string, item: string): Promise<void> {
    await this.prisma.affiliateClick.create({
      data: { userId, platform, itemSearched: item, clickedAt: new Date() }
    });
  }
}
```

**UI Components:**
```
frontend/app/components/commerce/
├── BuyButton.tsx              // "Order from Blinkit" button
├── PlatformSelector.tsx       // Choose delivery platform
├── PriceComparison.tsx        // Show prices across platforms
├── OneClickCart.tsx           // Pre-filled cart deep link
└── MissingIngredients.tsx     // Recipe missing items CTA
```

**Analytics Tracking:**
```prisma
model AffiliateClick {
  id           String   @id @default(cuid())
  userId       String
  platform     String
  itemSearched String
  recipeId     String?
  converted    Boolean  @default(false)
  revenue      Float?
  clickedAt    DateTime @default(now())
  
  @@index([platform, clickedAt])
  @@map("affiliate_clicks")
}
```

**Estimated Effort:** 2 developers × 3 weeks

---

#### 2.3 In-App Advertising

**Ad Networks to Integrate:**

| Network | Best For | Integration |
|---------|----------|-------------|
| Google AdMob | Banner, Interstitial, Rewarded | React Native SDK |
| Facebook Audience Network | Native Ads | React Native SDK |
| Unity Ads | Rewarded Video | React Native SDK |
| AppLovin MAX | Mediation | SDK |

**Implementation:**
```typescript
// frontend/src/services/ads.service.ts
import mobileAds, { BannerAd, InterstitialAd, RewardedAd } from 'react-native-google-mobile-ads';

class AdService {
  private interstitialAd: InterstitialAd;
  private rewardedAd: RewardedAd;
  
  async initialize(): Promise<void> {
    await mobileAds().initialize();
    this.loadInterstitial();
    this.loadRewarded();
  }
  
  async showInterstitial(): Promise<void> {
    if (this.interstitialAd.loaded) {
      await this.interstitialAd.show();
    }
  }
  
  async showRewardedAd(): Promise<boolean> {
    // Returns true if user watched full ad
    return new Promise((resolve) => {
      this.rewardedAd.addAdEventListener('rewarded', () => resolve(true));
      this.rewardedAd.show();
    });
  }
}
```

**Ad Placements:**
```
┌─────────────────────────────────────┐
│ Recipe Feed (Native Ad every 5th)  │  ← Sponsored Recipe Card
├─────────────────────────────────────┤
│ Recipe Detail - Before Ingredients │  ← Banner Ad (Free users)
├─────────────────────────────────────┤
│ After Recipe Complete              │  ← Interstitial
├─────────────────────────────────────┤
│ Unlock Premium Recipe              │  ← Rewarded Video
├─────────────────────────────────────┤
│ Shopping List Bottom               │  ← Banner Ad
└─────────────────────────────────────┘
```

**Premium User Check:**
```typescript
// Wrapper component to hide ads for premium users
const AdWrapper: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isPremium } = useUserStore();
  
  if (isPremium) return null;
  return <>{children}</>;
};
```

**Estimated Effort:** 1 developer × 1 week

---

#### 2.4 Premium Subscription (ScAN Pro)

**Subscription Tiers:**
```typescript
const SUBSCRIPTION_PLANS = {
  free: {
    price: 0,
    features: {
      recipesPerDay: 5,
      favorites: 10,
      ads: true,
      mealPlanning: false,
      familySharing: false,
      nutritionTracking: 'basic',
      exportLists: false,
    }
  },
  pro_monthly: {
    priceINR: 149,
    priceUSD: 4.99,
    features: {
      recipesPerDay: 'unlimited',
      favorites: 'unlimited',
      ads: false,
      mealPlanning: true,
      familySharing: 5,
      nutritionTracking: 'advanced',
      exportLists: true,
    }
  },
  pro_yearly: {
    priceINR: 999,  // ~45% discount
    priceUSD: 39.99,
    features: { /* same as monthly */ }
  }
};
```

**Payment Integration:**

**For India - Razorpay:**
```typescript
// backend/src/payments/razorpay.service.ts
import Razorpay from 'razorpay';

@Injectable()
export class RazorpayService {
  private razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
  
  async createSubscription(userId: string, planId: string) {
    const subscription = await this.razorpay.subscriptions.create({
      plan_id: planId,
      total_count: 12, // 12 months
      customer_notify: 1,
    });
    return subscription;
  }
}
```

**For Global - RevenueCat (Recommended):**
```typescript
// Handles Apple App Store + Google Play subscriptions
import Purchases from 'react-native-purchases';

await Purchases.configure({ apiKey: 'revenuecat_api_key' });

const offerings = await Purchases.getOfferings();
const purchaserInfo = await Purchases.purchasePackage(offerings.current.monthly);
```

**Database:**
```prisma
model Subscription {
  id              String    @id @default(cuid())
  userId          String    @unique
  user            User      @relation(fields: [userId], references: [id])
  plan            String    // "free", "pro_monthly", "pro_yearly"
  status          String    // "active", "cancelled", "expired", "trial"
  provider        String    // "razorpay", "apple", "google"
  externalId      String?   // Provider's subscription ID
  currentPeriodStart DateTime
  currentPeriodEnd   DateTime
  cancelledAt     DateTime?
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  @@map("subscriptions")
}
```

**Estimated Effort:** 2 developers × 2 weeks

---

### PHASE 3: AI & Intelligence (Weeks 13-18)
**Goal:** Smart features that differentiate from competitors

#### 3.1 AI Meal Planning

**Architecture:**
```
User Request: "Plan my meals for the week"
        │
        ▼
┌─────────────────────────────────────┐
│      MEAL PLANNING SERVICE          │
├─────────────────────────────────────┤
│ 1. Get user preferences             │
│ 2. Get current pantry               │
│ 3. Get dietary restrictions         │
│ 4. Get budget constraints           │
│ 5. Consider nutritional balance     │
└─────────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────────┐
│        LLM (Gemini Pro)             │
│  Generate 7-day meal plan with:     │
│  - Breakfast, Lunch, Dinner, Snacks │
│  - Use pantry items efficiently     │
│  - Minimize food waste              │
│  - Balance nutrition across days    │
└─────────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────────┐
│         OUTPUT                      │
│  - Daily meal cards                 │
│  - Consolidated shopping list       │
│  - Prep schedule                    │
│  - Estimated costs                  │
└─────────────────────────────────────┘
```

**LLM Prompt Template:**
```typescript
const MEAL_PLAN_PROMPT = `
You are a professional meal planner and nutritionist.

USER PROFILE:
- Diet: {{dietType}}
- Allergies: {{allergies}}
- Household Size: {{householdSize}}
- Cooking Skill: {{cookingSkill}}
- Max Cook Time: {{maxCookTime}} minutes
- Cuisine Preferences: {{cuisines}}
- Health Goals: {{healthGoals}}

CURRENT PANTRY:
{{pantryItems}}

TASK:
Create a {{days}}-day meal plan that:
1. Maximizes use of pantry items (especially expiring soon)
2. Minimizes food waste
3. Balances nutrition across days
4. Respects cooking time limits
5. Fits budget: {{budget}}

OUTPUT FORMAT (JSON):
{
  "days": [
    {
      "date": "Monday",
      "meals": {
        "breakfast": { "name": "", "prepTime": 0, "ingredients": [], "pantryUsed": [] },
        "lunch": { ... },
        "dinner": { ... },
        "snacks": [{ ... }]
      },
      "totalCalories": 0,
      "nutritionSummary": { "protein": "g", "carbs": "g", "fat": "g" }
    }
  ],
  "shoppingList": [{ "item": "", "quantity": "", "estimatedPrice": 0 }],
  "totalEstimatedCost": 0,
  "prepTips": [""]
}
`;
```

**Estimated Effort:** 2 developers × 3 weeks

---

#### 3.2 Expiry-Based Recipe Suggestions

```typescript
// backend/src/recipe/expiry-recipes.service.ts
@Injectable()
export class ExpiryRecipeService {
  async getExpiringItemRecipes(userId: string): Promise<Recipe[]> {
    // Get items expiring in next 3 days
    const expiringItems = await this.prisma.pantryItem.findMany({
      where: {
        userId,
        expiryDate: {
          lte: addDays(new Date(), 3),
          gte: new Date()
        }
      },
      orderBy: { expiryDate: 'asc' }
    });
    
    if (expiringItems.length === 0) return [];
    
    // Prioritize these ingredients in recipe search
    const ingredients = expiringItems.map(i => i.ingredientName);
    
    return this.recipeService.findRecipes({
      mustInclude: ingredients,
      prioritizeExpiring: true
    });
  }
}
```

**Push Notification:**
```typescript
// "Your tomatoes expire in 2 days! Here are 5 recipes to use them"
await this.notificationService.send({
  userId,
  title: "🍅 Use it before you lose it!",
  body: `Your ${item.name} expires in ${daysLeft} days. Tap for recipe ideas!`,
  data: { screen: 'expiring-recipes', itemId: item.id }
});
```

**Estimated Effort:** 1 developer × 1 week

---

#### 3.3 Voice-to-Add Items

**Speech Recognition Options:**

| Solution | Cost | Quality | Offline |
|----------|------|---------|---------|
| React Native Voice | Free | Good | Partial |
| Google Speech-to-Text | $0.006/15s | Excellent | No |
| Whisper (OpenAI) | $0.006/min | Excellent | No |
| On-device (iOS/Android) | Free | Good | Yes |

**Implementation:**
```typescript
// frontend/src/services/voice.service.ts
import Voice from '@react-native-voice/voice';

class VoiceService {
  async startListening(): Promise<string> {
    return new Promise((resolve, reject) => {
      Voice.onSpeechResults = (event) => {
        const text = event.value?.[0] || '';
        resolve(text);
      };
      Voice.start('en-IN');
    });
  }
  
  parseVoiceInput(text: string): ParsedItem[] {
    // "Add 2 kg tomatoes and 500 grams onions"
    // Use regex or NLP to extract items
    const pattern = /(\d+)\s*(kg|g|ml|l|pcs|pieces?)?\s+(\w+)/gi;
    const matches = [...text.matchAll(pattern)];
    
    return matches.map(m => ({
      quantity: parseFloat(m[1]),
      unit: normalizeUnit(m[2]),
      name: m[3]
    }));
  }
}
```

**Estimated Effort:** 1 developer × 1 week

---

### PHASE 4: Analytics & Growth (Weeks 19-24)
**Goal:** Data-driven optimization and B2B features

#### 4.1 User Analytics Dashboard

**Metrics to Track:**
```typescript
interface UserAnalytics {
  // Engagement
  sessionsPerWeek: number;
  avgSessionDuration: number;
  recipesViewed: number;
  recipesCooked: number;
  itemsScanned: number;
  
  // Pantry
  totalItemsTracked: number;
  itemsExpiredThisMonth: number;
  wasteReductionScore: number; // percentage
  mostUsedIngredients: string[];
  
  // Shopping
  shoppingListsCreated: number;
  affiliateClicksThisMonth: number;
  estimatedSavings: number;
  
  // Nutrition (Premium)
  avgDailyCalories: number;
  macroBreakdown: { protein: number; carbs: number; fat: number };
  nutritionScore: number;
}
```

**Admin Analytics (Internal):**
```typescript
interface BusinessMetrics {
  // User Metrics
  dau: number;
  mau: number;
  retention: { day1: number; day7: number; day30: number };
  churnRate: number;
  
  // Revenue
  mrr: number;  // Monthly Recurring Revenue
  arpu: number; // Average Revenue Per User
  ltv: number;  // Lifetime Value
  affiliateRevenue: number;
  adRevenue: number;
  subscriptionRevenue: number;
  
  // Product
  topRecipes: Recipe[];
  topSearchedIngredients: string[];
  scanSuccessRate: number;
  avgPantrySize: number;
}
```

**Tools:**
- **Mixpanel** or **Amplitude** for product analytics
- **Metabase** or **Grafana** for internal dashboards
- **Firebase Analytics** for mobile events

**Estimated Effort:** 1 developer × 2 weeks

---

## 🛠️ Technical Stack

### Frontend (React Native / Expo)
```json
{
  "dependencies": {
    "expo": "~50.0.0",
    "expo-camera": "~14.0.0",
    "expo-barcode-scanner": "~12.0.0",
    "expo-notifications": "~0.27.0",
    "expo-image-picker": "~14.7.0",
    "@react-native-voice/voice": "^3.2.4",
    "react-native-deck-swiper": "^2.0.0",
    "react-native-reanimated": "~3.6.0",
    "react-native-gesture-handler": "~2.14.0",
    "react-native-google-mobile-ads": "^12.0.0",
    "react-native-purchases": "^7.0.0",
    "zustand": "^4.5.0",
    "@tanstack/react-query": "^5.0.0",
    "axios": "^1.6.0"
  }
}
```

### Backend (NestJS)
```json
{
  "dependencies": {
    "@nestjs/core": "^10.0.0",
    "@nestjs/platform-express": "^10.0.0",
    "@prisma/client": "^5.0.0",
    "@google/generative-ai": "^0.2.0",
    "@google-cloud/vision": "^4.0.0",
    "razorpay": "^2.9.0",
    "ioredis": "^5.3.0",
    "bull": "^4.12.0",
    "passport-jwt": "^4.0.0",
    "class-validator": "^0.14.0",
    "firebase-admin": "^12.0.0"
  }
}
```

### Infrastructure
```yaml
# docker-compose.yml
services:
  api:
    build: ./backend
    ports: ["3000:3000"]
    depends_on: [postgres, redis]
    
  postgres:
    image: postgres:15
    volumes: ["pgdata:/var/lib/postgresql/data"]
    
  redis:
    image: redis:7-alpine
    
  worker:
    build: ./backend
    command: ["node", "dist/worker.js"]
    depends_on: [redis]
```

---

## 📡 API & Integration Requirements

### Third-Party APIs Needed

| API | Purpose | Cost | Priority |
|-----|---------|------|----------|
| Google Gemini | Recipe generation, meal planning | Free tier + $0.001/1K tokens | P0 |
| Google Cloud Vision | Image recognition | $1.50/1000 images | P1 |
| OpenFoodFacts | Barcode lookup | Free | P0 |
| Firebase Cloud Messaging | Push notifications | Free tier sufficient | P0 |
| Razorpay | Payments (India) | 2% per transaction | P1 |
| RevenueCat | Subscription management | Free < $2.5K MRR | P1 |
| Google AdMob | Advertisements | Revenue share | P2 |
| Blinkit/Zepto | Affiliate deep links | Commission based | P1 |
| Mixpanel | Analytics | Free < 100K events | P2 |

### API Keys Required
```env
# .env file
DATABASE_URL=postgresql://...
REDIS_URL=redis://...

# AI/ML
GOOGLE_GEMINI_API_KEY=xxx
GOOGLE_CLOUD_CREDENTIALS=path/to/service-account.json

# Payments
RAZORPAY_KEY_ID=xxx
RAZORPAY_KEY_SECRET=xxx
REVENUECAT_API_KEY=xxx

# Notifications
FIREBASE_PROJECT_ID=xxx
FIREBASE_PRIVATE_KEY=xxx

# Ads
ADMOB_APP_ID=xxx
ADMOB_BANNER_ID=xxx
ADMOB_INTERSTITIAL_ID=xxx

# Affiliates
BLINKIT_AFFILIATE_CODE=xxx
ZEPTO_AFFILIATE_CODE=xxx

# Analytics
MIXPANEL_TOKEN=xxx
SENTRY_DSN=xxx
```

---

## 🖥️ Infrastructure & DevOps

### Recommended Cloud Setup (AWS)

```
┌─────────────────────────────────────────────────────────┐
│                    AWS Architecture                      │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌─────────────┐     ┌─────────────┐     ┌────────────┐│
│  │ CloudFront  │────▶│   ALB       │────▶│ ECS Fargate││
│  │    (CDN)    │     │(Load Balancer)│   │  (API)     ││
│  └─────────────┘     └─────────────┘     └────────────┘│
│                                                 │        │
│                            ┌────────────────────┘        │
│                            ▼                             │
│  ┌─────────────┐     ┌─────────────┐     ┌────────────┐│
│  │     S3      │     │   RDS       │     │ ElastiCache││
│  │  (Images)   │     │ (Postgres)  │     │  (Redis)   ││
│  └─────────────┘     └─────────────┘     └────────────┘│
│                                                          │
│  ┌─────────────┐     ┌─────────────┐                    │
│  │ CloudWatch  │     │   Lambda    │                    │
│  │ (Logs/Alerts)│    │ (Workers)   │                    │
│  └─────────────┘     └─────────────┘                    │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

### Alternative: Budget Setup (Railway/Render)

| Service | Provider | Cost/Month |
|---------|----------|------------|
| API Server | Railway | $5-20 |
| Database | Railway Postgres | $5-20 |
| Redis | Upstash | Free-$10 |
| Storage | Cloudflare R2 | Free-$5 |
| CDN | Cloudflare | Free |

### CI/CD Pipeline
```yaml
# .github/workflows/deploy.yml
name: Deploy
on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: pnpm install
      - run: pnpm test
      
  deploy-backend:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: aws-actions/configure-aws-credentials@v4
      - run: |
          docker build -t scan-api ./backend
          docker push $ECR_REGISTRY/scan-api
          aws ecs update-service --cluster prod --service api
          
  deploy-mobile:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: expo/expo-github-action@v8
      - run: eas build --platform all --non-interactive
```

---

## 👥 Team & Resources

### Minimum Viable Team (Pre-Funding)

| Role | Count | Skills | Monthly Cost (India) |
|------|-------|--------|---------------------|
| Full-Stack Developer | 2 | React Native, NestJS, PostgreSQL | ₹80K-1.2L each |
| ML/AI Developer | 1 | Python, TensorFlow, LLMs | ₹1L-1.5L |
| UI/UX Designer | 1 | Figma, Mobile Design | ₹50K-80K |
| Product Manager | 1 | Analytics, User Research | ₹80K-1.2L |
| **Total** | **5** | | **₹3.9L-5.5L/month** |

### Post-Funding Team (Series A)

| Role | Count | Purpose |
|------|-------|---------|
| Engineering Lead | 1 | Architecture, Code Review |
| Frontend Developers | 2 | React Native, Web |
| Backend Developers | 2 | NestJS, Microservices |
| ML Engineer | 1 | Model Training, MLOps |
| DevOps Engineer | 1 | Infrastructure, CI/CD |
| QA Engineer | 1 | Testing, Automation |
| Product Manager | 1 | Roadmap, Analytics |
| Designer | 1 | UI/UX, Brand |
| Growth/Marketing | 1 | User Acquisition |
| **Total** | **12** | |

### External Resources

| Resource | Purpose | Cost |
|----------|---------|------|
| Legal (One-time) | Privacy Policy, Terms | ₹50K-1L |
| CA Services | GST, Compliance | ₹10K/month |
| AWS Credits | Startup Program | Apply for free |
| Google Cloud Credits | Startup Program | Apply for free |

---

## 💵 Cost Estimates

### Monthly Operating Costs (MVP Phase)

| Category | Item | Cost/Month |
|----------|------|------------|
| **Infrastructure** | | |
| | Cloud Hosting (Railway/Render) | $30-50 |
| | Database (Postgres) | $20-30 |
| | Redis Cache | $10-20 |
| | Storage (S3/R2) | $5-10 |
| | CDN | Free-$10 |
| **APIs** | | |
| | Google Gemini | $20-50 |
| | Google Cloud Vision | $50-100 |
| | Firebase (Notifications) | Free |
| **Services** | | |
| | Error Tracking (Sentry) | Free-$26 |
| | Analytics (Mixpanel) | Free |
| | RevenueCat | Free < $2.5K MRR |
| **App Stores** | | |
| | Apple Developer | $99/year |
| | Google Play | $25 one-time |
| **Total** | | **$150-300/month** |

### Monthly Operating Costs (Scale Phase - 100K Users)

| Category | Item | Cost/Month |
|----------|------|------------|
| **Infrastructure** | | |
| | AWS ECS/Fargate | $500-800 |
| | RDS PostgreSQL | $200-400 |
| | ElastiCache | $100-200 |
| | S3 + CloudFront | $100-200 |
| **APIs** | | |
| | Google Gemini | $500-1000 |
| | Google Cloud Vision | $500-1000 |
| **Services** | | |
| | Sentry Pro | $89 |
| | Mixpanel Growth | $200 |
| | RevenueCat | 1% of revenue |
| **Total** | | **$2,200-4,000/month** |

---

## 📅 Timeline

```
┌─────────────────────────────────────────────────────────────────────┐
│                    24-WEEK IMPLEMENTATION TIMELINE                   │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│ PHASE 1: MVP Enhancement (Weeks 1-6)                                │
│ ════════════════════════                                            │
│ W1-W2  │████████│ Onboarding Flow + User Preferences                │
│ W2-W3  │████████│ Recipe Favorites & Sharing                        │
│ W3-W5  │████████████████│ Swipe-Based Recipe Discovery              │
│ W4-W6  │████████████████│ Multi-Item Scanning + Image Recognition   │
│                                                                      │
│ PHASE 2: Commerce Integration (Weeks 7-12)                          │
│ ══════════════════════════════════════════                          │
│ W7-W8  │████████│ Shopping List Management                          │
│ W8-W11 │████████████████████████│ Quick Commerce Integration        │
│ W11-W12│████████│ In-App Advertising                                │
│ W10-W12│████████████████│ Premium Subscriptions                     │
│                                                                      │
│ PHASE 3: AI & Intelligence (Weeks 13-18)                            │
│ ════════════════════════════════════════                            │
│ W13-W16│████████████████████████│ AI Meal Planning                  │
│ W16-W17│████████│ Expiry-Based Recipes                              │
│ W17-W18│████████│ Voice-to-Add                                      │
│                                                                      │
│ PHASE 4: Analytics & Polish (Weeks 19-24)                           │
│ ═════════════════════════════════════════                           │
│ W19-W21│████████████████│ Analytics Dashboard                       │
│ W21-W23│████████████████│ Performance Optimization                  │
│ W23-W24│████████│ Bug Fixes + Pitch Demo Prep                       │
│                                                                      │
│ ──────────────────────────────────────────────────────────────────  │
│ 🚀 PITCH READY: Week 24 (End of Month 6)                            │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## ✅ Pre-Pitch Checklist

### Technical
- [ ] Core app stable and crash-free
- [ ] Barcode scanning works reliably
- [ ] Recipe generation fast (<5 seconds)
- [ ] Shopping list → Commerce deep links working
- [ ] Basic analytics tracking
- [ ] 100 beta users tested

### Business
- [ ] Privacy Policy + Terms of Service
- [ ] App Store listings ready
- [ ] Demo video (2-3 minutes)
- [ ] Pitch deck (15-20 slides)
- [ ] Financial projections (3-year)
- [ ] Competitor analysis
- [ ] Go-to-market strategy

### Metrics to Show
- [ ] User retention (Day 1, Day 7)
- [ ] Recipes generated per user
- [ ] Shopping list conversion rate
- [ ] NPS score from beta users
- [ ] Affiliate revenue (even if small)

---

## 📚 Resources & References

### Documentation
- [Expo Documentation](https://docs.expo.dev)
- [NestJS Documentation](https://docs.nestjs.com)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Google Gemini API](https://ai.google.dev/docs)
- [RevenueCat Integration](https://www.revenuecat.com/docs)

### Startup Programs (Free Credits)
- [AWS Activate](https://aws.amazon.com/activate/) - Up to $100K credits
- [Google Cloud for Startups](https://cloud.google.com/startup) - Up to $100K credits
- [Microsoft for Startups](https://startups.microsoft.com/) - Up to $150K credits
- [MongoDB Atlas](https://www.mongodb.com/startups) - Free tier + credits

### Learning Resources
- React Native Best Practices
- Mobile App Monetization Strategies
- Food Tech Startup Case Studies

---

*Document Version: 1.0*  
*Last Updated: February 2026*  
*Next Review: After Phase 1 completion*
