# Frontend-Backend API Verification

## ✅ API Alignment Status

### Authentication APIs

#### POST /auth/register
**Backend DTO:**
```typescript
{
  email: string;
  password: string;  // min 6 chars
  name?: string;
}
```

**Frontend Implementation:** ✅ CORRECT
```dart
await _apiService.register(
  email: email,
  password: password,
  name: name,
);
```

**Backend Response:**
```typescript
{
  access_token: string;
  user: {
    id: string;
    email: string;
    name: string | null;
  }
}
```

---

#### POST /auth/login
**Backend DTO:**
```typescript
{
  email: string;
  password: string;
}
```

**Frontend Implementation:** ✅ CORRECT
```dart
await _apiService.login(
  email: email,
  password: password,
);
```

---

#### GET /auth/me
**Backend:** Requires `Authorization: Bearer <token>` header

**Frontend Implementation:** ✅ CORRECT
```dart
await _apiService.getMe();
```

---

### Scanning APIs

#### POST /scan/barcode
**Backend DTO:**
```typescript
{
  barcode: string;
  manualIngredient?: string;
}
```

**Frontend Implementation:** ✅ CORRECT
```dart
await _apiService.scanBarcode(barcode);
```

**Backend Response:**
```typescript
{
  success: boolean;
  ingredient: {
    name: string;         // normalized ingredient name
    quantity: number;
    unit: string;
    confidence: number;   // 0-1
  } | null;
  raw_detection?: Record<string, any>;
  error?: string;
}
```

---

#### POST /scan/image
**Backend DTO:**
```typescript
{
  imageBase64: string;
  manualIngredient?: string;
}
```

**Frontend Implementation:** ✅ CORRECT
```dart
await _apiService.scanImage(imageBase64);
```

---

### Pantry APIs

#### POST /scan/pantry/add
**Backend DTO:**
```typescript
{
  ingredientName: string;    // ✅ FIXED (was productName)
  quantity: number;          // ✅ FIXED (now double, not int)
  unit: string;              // "pcs", "g", "ml", "tsp", "tbsp"
  expiryDate?: string;       // ISO date format
  source: string;            // "scan" or "manual"
  confidence?: number;       // 0-1
}
```

**Frontend Implementation:** ✅ FIXED
```dart
await _apiService.addToPantry(
  ingredientName: ingredientName,  // ✅ Changed from productName
  quantity: quantity,               // ✅ Now supports double
  unit: unit,
  expiryDate: expiryDate,
  source: source,
  confidence: confidence,
);
```

**Backend Response:**
```typescript
{
  success: boolean;
  pantryItem: {
    id: string;
    ingredientName: string;
    quantity: number;
    unit: string;
    expiryDate: Date | null;
    source: string;
  }
}
```

---

#### GET /scan/pantry
**Backend Response:**
```typescript
[
  {
    id: string;
    ingredientName: string;
    quantity: number;
    unit: string;
    expiryDate: Date | null;
    source: string;
    createdAt: Date;
    updatedAt: Date;
  }
]
```

**Frontend Model Mapping:** ✅ FIXED
```dart
factory GroceryItem.fromJson(Map<String, dynamic> json) {
  return GroceryItem(
    id: json['id'],
    name: json['ingredientName'],  // ✅ Changed from productName
    quantity: json['quantity'],
    unit: json['unit'],
    addedDate: DateTime.parse(json['createdAt']),
    confidence: json['confidence'],
    // Category is inferred from ingredient name
  );
}
```

---

#### PATCH /scan/pantry/:id
**Backend DTO:**
```typescript
{
  quantityChange: number;
  action: "consume" | "adjust" | "expire";
}
```

**Frontend Implementation:** ✅ CORRECT
```dart
await _apiService.updatePantryItem(
  itemId: itemId,
  quantityChange: quantityChange,
  action: action,
);
```

---

#### DELETE /scan/pantry/:id
**Frontend Implementation:** ✅ CORRECT
```dart
await _apiService.removePantryItem(itemId);
```

---

### Recipe APIs

#### POST /recipes/generate
**Backend DTO:**
```typescript
{
  dishType?: string;              // "curry", "rice", "bread", "salad"
  ethnicity?: string;             // "indian", "italian", "thai", "mexican"
  dietaryRestrictions?: any[];    // ["vegetarian", "vegan", "gluten-free"]
}
```

**Frontend Implementation:** ✅ FIXED
```dart
await _apiService.generateRecipes(
  dishType: dishType,               // ✅ Changed from specificIngredients
  ethnicity: ethnicity,             // ✅ Added
  dietaryRestrictions: restrictions,// ✅ Added
);
```

**Backend Response:**
```typescript
{
  recipes: [
    {
      id: string;
      recipeName: string;
      description?: string;
      prepTime: number;
      cookTime?: number;
      servings?: number;
      difficulty: string;
      cuisine?: string;
      ingredientsUsed: any[];        // Array of ingredients from pantry
      missingIngredients: any[];     // What's missing
      missedIngredientsCount: number;
      tags: any[];
      instructions: string;          // Can be string or array
      vegetarian: boolean;
      vegan: boolean;
      glutenFree: boolean;
      confidence: number;
      fromCache: boolean;
    }
  ],
  cacheHit: boolean;
  llmCalled: boolean;
  totalRecipes: number;
  generatedAt: string;
}
```

**Frontend Model Parsing:** ✅ FIXED
```dart
factory Recipe.fromJson(Map<String, dynamic> json) {
  return Recipe(
    id: json['id'],
    name: json['recipeName'],           // ✅ Changed from 'name'
    prepTimeMinutes: json['prepTime'],
    cookTimeMinutes: json['cookTime'],
    ingredients: parseIngredients(json['ingredientsUsed']), // ✅ Changed
    instructions: parseInstructions(json['instructions']),   // ✅ Handles both string and array
    category: json['cuisine'],          // ✅ Changed from 'category'
    servings: json['servings'],
    difficulty: json['difficulty'],
  );
}
```

---

## 🔧 Key Changes Made

### 1. Pantry Item Field Names
- **Changed:** `productName` → `ingredientName`
- **Changed:** `category` → Auto-inferred from ingredient name
- **Changed:** `brand` → Removed (not in backend)
- **Added:** `source` field ("scan" or "manual")
- **Added:** `confidence` field (0-1)
- **Added:** `expiryDate` field (optional)

### 2. Recipe Generation Parameters
- **Changed:** `specificIngredients` → Removed (backend uses pantry automatically)
- **Changed:** `maxRecipes` → Removed (backend decides)
- **Added:** `dishType` (e.g., "curry", "rice")
- **Added:** `ethnicity` (e.g., "indian", "italian")
- **Added:** `dietaryRestrictions` (e.g., ["vegetarian"])

### 3. Recipe Response Parsing
- **Changed:** `name` → `recipeName`
- **Changed:** `ingredients` → `ingredientsUsed`
- **Changed:** `category` → `cuisine`
- **Added:** Smart parsing for ingredients (handles string or object array)
- **Added:** Smart parsing for instructions (handles string or array)

### 4. Data Types
- **Changed:** Pantry quantity from `int` to `double` for better precision
- **Added:** Category inference logic based on ingredient name

---

## 📝 Backend Data Flow

### Pantry Items
```
Frontend → Backend → Database
├─ ingredientName gets normalized (e.g., "Potato" → "potato")
├─ Unit gets normalized (e.g., "pieces" → "pcs")
├─ Duplicate ingredients get merged (quantities added)
└─ All changes logged in pantry_logs table
```

### Recipe Generation
```
Frontend Request → Backend
├─ Fetches user's pantry items
├─ Generates signature from (ingredients + constraints)
├─ Checks recipe_cache table
├─ If cache miss:
│   ├─ Calls OpenAI/Gemini LLM
│   ├─ Validates response
│   └─ Caches result
└─ Returns recipes with availability percentage
```

---

## ✅ Verification Checklist

- [x] Authentication endpoints aligned
- [x] Scan endpoints aligned
- [x] Pantry CRUD operations aligned
- [x] Recipe generation aligned
- [x] Request DTOs match backend validation
- [x] Response models parse backend data correctly
- [x] Error handling implemented
- [x] JWT token management working
- [x] Offline fallback for pantry (Hive)
- [x] Category inference for grocery items

---

## 🧪 Testing Recommendations

### 1. Authentication Flow
```bash
# Register
POST /auth/register
{"email": "test@test.com", "password": "test123", "name": "Test User"}

# Login
POST /auth/login
{"email": "test@test.com", "password": "test123"}

# Save the access_token from response
```

### 2. Pantry Operations
```bash
# Add item
POST /scan/pantry/add
Authorization: Bearer <token>
{
  "ingredientName": "butter",
  "quantity": 500,
  "unit": "g",
  "source": "manual",
  "confidence": 0.9
}

# Get pantry
GET /scan/pantry
Authorization: Bearer <token>
```

### 3. Recipe Generation
```bash
# Generate recipes
POST /recipes/generate
Authorization: Bearer <token>
{
  "ethnicity": "indian",
  "dishType": "curry",
  "dietaryRestrictions": ["vegetarian"]
}
```

---

## 🚨 Common Issues & Solutions

### Issue: "Unauthorized" on all requests
**Solution:** Check if JWT token is being sent in headers:
```dart
'Authorization': 'Bearer $token'
```

### Issue: "Invalid ingredient name"
**Solution:** Backend validates against 70+ known ingredients. Check `ingredient-normalizer.service.ts` for valid names.

### Issue: Empty pantry error
**Solution:** Backend requires at least 1 pantry item before generating recipes.

### Issue: Category showing as null
**Solution:** Category is now auto-inferred. Check `GroceryItem._inferCategory()` logic.

---

## 📚 Additional Resources

- Backend API Docs: `/backend/SCANNING_GUIDE.md`
- Backend Quick Reference: `/backend/QUICK_REFERENCE.md`
- Postman Collection: `/backend/ScAN_API.postman_collection.json`
- Integration Guide: `/INTEGRATION_GUIDE.md`
