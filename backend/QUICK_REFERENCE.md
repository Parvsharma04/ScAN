# ScAN Scanning Module - Quick Reference

## 🚀 Start Development

```bash
pnpm run start:dev
# Server runs on http://localhost:3000
```

## 📋 API Quick Calls

### 1. Register User
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@test.com",
    "password": "pass123",
    "name": "John"
  }'
```
**Response:** `{ access_token: "...", user: {...} }`

### 2. Scan Barcode
```bash
curl -X POST http://localhost:3000/scan/barcode \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"barcode": "5901234123457"}'
```
**Response:** `{ success: true, ingredient: { name: "butter", quantity: 500, unit: "g", confidence: 0.9 } }`

### 3. Scan Image (OCR)
```bash
curl -X POST http://localhost:3000/scan/image \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"imageBase64": "iVBORw0KGgo..."}'
```

### 4. Add to Pantry
```bash
curl -X POST http://localhost:3000/scan/pantry/add \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "ingredientName": "butter",
    "quantity": 500,
    "unit": "g",
    "source": "scan"
  }'
```

### 5. Get Pantry Items
```bash
curl -X GET http://localhost:3000/scan/pantry \
  -H "Authorization: Bearer TOKEN"
```

### 6. Consume Item
```bash
curl -X PATCH http://localhost:3000/scan/pantry/ITEM_ID \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "quantityChange": -250,
    "action": "consume"
  }'
```

### 7. Delete Item
```bash
curl -X DELETE http://localhost:3000/scan/pantry/ITEM_ID \
  -H "Authorization: Bearer TOKEN"
```

---

## 🔑 Key Files

| File | Purpose |
|------|---------|
| `src/auth/auth.service.ts` | Login/register logic |
| `src/scan/barcode.service.ts` | OpenFoodFacts integration |
| `src/scan/image.service.ts` | Google Vision API integration |
| `src/scan/ingredient-normalizer.service.ts` | Ingredient parsing & mapping |
| `src/scan/scan.service.ts` | Orchestration logic |
| `prisma/schema.prisma` | Database schema |
| `.env` | Configuration |

---

## 📊 Architecture

```
Frontend (Mobile/Web)
         ↓
   API Gateway
         ↓
Auth Guard (JWT)
         ↓
┌─────────────────────────────────┐
│ Scan Module                     │
├─────────────────────────────────┤
│ BarcodeService                  │
│  └→ OpenFoodFacts API           │
│                                 │
│ ImageService                    │
│  └→ Google Cloud Vision API     │
│                                 │
│ IngredientNormalizer            │
│  └→ 70+ ingredient mappings     │
│                                 │
│ ScanService (Orchestrator)      │
│  └→ Prisma Database             │
└─────────────────────────────────┘
         ↓
    SQLite (dev)
  PostgreSQL (prod)
```

---

## 🧪 Test Barcode Numbers

OpenFoodFacts has 2M+ products. Common test barcodes:

- `5901234123457` - Butter/Margarine
- `5010277025891` - Coca-Cola
- `8711000954546` - Heinz Tomato Ketchup

Or search: https://world.openfoodfacts.org

---

## ⚙️ Configuration

### .env
```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="dev-secret-change-in-prod"
GOOGLE_CLOUD_PROJECT_ID="optional-for-vision"
GOOGLE_CLOUD_VISION_KEY="optional"
PORT=3000
```

### Switch to PostgreSQL (Production)
```env
DATABASE_URL="postgresql://user:password@localhost:5432/scan_db"
```

---

## 🐛 Debug Mode

```bash
# Verbose logging
DEBUG=* pnpm run start:dev

# Watch TypeScript
pnpm run start:debug

# Build only (no run)
pnpm run build
```

---

## ✅ What's Working

- ✅ User registration & JWT auth
- ✅ Barcode scanning → ingredient detection
- ✅ Image OCR → ingredient detection
- ✅ Ingredient normalization (70+ items)
- ✅ Pantry CRUD operations
- ✅ Consumption tracking
- ✅ Type-safe with TypeScript
- ✅ Input validation

---

## 🔮 Coming Next

- Recipe recommendation engine
- Quick-commerce integration
- Mobile app
- Advanced ML recognition
- Meal planning
- Nutrition tracking

---

**Status:** MVP Scanning Module - COMPLETE ✅
**Next:** Add recipe recommendation engine
