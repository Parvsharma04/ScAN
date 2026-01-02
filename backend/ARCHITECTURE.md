# ScAN Architecture Diagram

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER                                 │
├─────────────────────────────────────────────────────────────────┤
│  Mobile App (Flutter)          │   Web App (React/Vue)          │
│  - Barcode Scanner UI          │   - Receipt Upload             │
│  - Photo Capture               │   - Inventory Dashboard        │
│  - Pantry View                 │   - Recipe Display             │
└─────────────────┬───────────────────────────┬────────────────────┘
                  │                           │
                  │        HTTP/JSON          │
                  │      (with JWT Token)     │
                  └───────────────┬───────────┘
                                  │
┌─────────────────────────────────────────────────────────────────┐
│                    API GATEWAY / LOAD BALANCER                  │
├─────────────────────────────────────────────────────────────────┤
│  - HTTPS/TLS                                                    │
│  - Rate Limiting                                                │
│  - CORS Handling                                                │
└─────────────────────────────────────────────────────────────────┘
                                  │
                 ┌────────────────────────────────┐
                 │                                │
┌────────────────────────────┐   ┌────────────────────────────┐
│   AUTH MIDDLEWARE          │   │   VALIDATION LAYER        │
│  JWT Token Verification    │   │  Input DTO Validation     │
│  User Authorization        │   │  Type Safety              │
└────────────────────────────┘   └────────────────────────────┘
                 │                                │
                 └────────────────┬───────────────┘
                                  │
┌─────────────────────────────────────────────────────────────────┐
│                    NESTJS APPLICATION                           │
├──────────────────┬──────────────────┬──────────────────────────┤
│                  │                  │                          │
│  AUTH MODULE     │  SCAN MODULE     │  DATABASE MODULE         │
│  ├─ Controller   │  ├─ Controller   │  └─ Prisma Service       │
│  ├─ Service      │  ├─ Service      │     (ORM Wrapper)        │
│  ├─ JWT Strategy │  ├─ BarcodeService       │
│  └─ Guard        │  ├─ ImageService         │
│                  │  ├─ IngredientNormalizer │
│                  │  └─ DTOs                 │
└──────────────────┴──────────────────┴──────────────────────────┘
                                  │
                 ┌────────────────┴────────────────┐
                 │                                │
        ┌────────────────┐              ┌──────────────────┐
        │  EXTERNAL APIs │              │  DATABASE LAYER  │
        ├────────────────┤              ├──────────────────┤
        │                │              │                  │
        │ OpenFoodFacts  │              │  SQLite (dev)    │
        │ - Barcode → Product           │  PostgreSQL      │
        │ - Quantity, Category          │  (production)    │
        │ - Confidence: 0.9             │                  │
        │                │              │  Tables:         │
        │ Google Vision  │              │  - users         │
        │ - Image → Text │              │  - pantry_items  │
        │ - Label Detection             │  - pantry_logs   │
        │ - Confidence: 0.7             │  - scan_logs     │
        └────────────────┘              └──────────────────┘
```

## Request Flow: Barcode Scanning

```
User (Mobile)
    │
    ├─ [Scan Barcode: "5901234123457"]
    │
    ├─ HTTP POST /scan/barcode
    │  Header: Authorization: Bearer JWT_TOKEN
    │  Body: { barcode: "5901234123457" }
    │
    ├─→ NestJS Server
    │    │
    │    ├─ JwtAuthGuard (verify token)
    │    │
    │    ├─ ScanController.scanBarcode()
    │    │    │
    │    │    ├─ ScanService.scanBarcode()
    │    │    │    │
    │    │    │    ├─ BarcodeService.scanBarcode()
    │    │    │    │    │
    │    │    │    │    ├─ HTTP GET to OpenFoodFacts API
    │    │    │    │    │  "https://world.openfoodfacts.org/api/v0/product/5901234123457.json"
    │    │    │    │    │
    │    │    │    │    ├─ Response: {
    │    │    │    │    │    product_name: "Amul Butter",
    │    │    │    │    │    quantity: "500g",
    │    │    │    │    │    brands: "Amul"
    │    │    │    │    │  }
    │    │    │    │    │
    │    │    │    │    ├─ IngredientNormalizer.parseProductString()
    │    │    │    │    │  "Amul Butter 500g" → { name: "butter", quantity: 500, unit: "g" }
    │    │    │    │    │
    │    │    │    │    └─ Return: { success: true, ingredient: {...}, confidence: 0.9 }
    │    │    │    │
    │    │    │    ├─ Log scan attempt (ScanLog table)
    │    │    │    │
    │    │    │    └─ Return response to controller
    │    │    │
    │    │    └─ Return JSON response
    │    │
    │    └─ HTTP 200 OK
    │
    └─← Response to Client
       {
         "success": true,
         "ingredient": {
           "name": "butter",
           "quantity": 500,
           "unit": "g",
           "confidence": 0.9
         },
         "raw_detection": {
           "product_name": "Amul Butter",
           "brands": "Amul"
         }
       }
```

## Request Flow: Add to Pantry

```
User (Mobile)
    │
    ├─ [Click: Add to Pantry]
    │
    ├─ HTTP POST /scan/pantry/add
    │  Header: Authorization: Bearer JWT_TOKEN
    │  Body: {
    │    ingredientName: "butter",
    │    quantity: 500,
    │    unit: "g",
    │    source: "scan",
    │    expiryDate: "2025-06-28"
    │  }
    │
    ├─→ NestJS Server
    │    │
    │    ├─ JwtAuthGuard (verify token)
    │    │
    │    ├─ ScanController.addToPantry()
    │    │    │
    │    │    ├─ ScanService.addToPantry()
    │    │    │    │
    │    │    │    ├─ Normalize ingredient name: "butter" → "butter" ✓
    │    │    │    ├─ Normalize unit: "g" → "g" ✓
    │    │    │    │
    │    │    │    ├─ Check existing: SELECT FROM pantry_items
    │    │    │    │  WHERE userId = "user123" AND ingredientName = "butter"
    │    │    │    │
    │    │    │    ├─ If NOT exists:
    │    │    │    │  └─ INSERT into pantry_items {
    │    │    │    │       userId: "user123",
    │    │    │    │       ingredientName: "butter",
    │    │    │    │       quantity: 500,
    │    │    │    │       unit: "g",
    │    │    │    │       expiryDate: "2025-06-28",
    │    │    │    │       source: "scan",
    │    │    │    │       confidence: 0.9
    │    │    │    │     }
    │    │    │    │
    │    │    │    ├─ If EXISTS:
    │    │    │    │  └─ UPDATE pantry_items
    │    │    │    │     SET quantity = quantity + 500
    │    │    │    │
    │    │    │    ├─ INSERT into pantry_logs {
    │    │    │    │   userId: "user123",
    │    │    │    │   pantryItemId: "item123",
    │    │    │    │   action: "add",
    │    │    │    │   quantityChange: 500
    │    │    │    │ }
    │    │    │    │
    │    │    │    └─ Return success response with item ID
    │    │    │
    │    │    └─ Return JSON response
    │    │
    │    └─ HTTP 201 Created
    │
    └─← Response to Client
       {
         "success": true,
         "pantryItem": {
           "id": "item123",
           "ingredientName": "butter",
           "quantity": 500,
           "unit": "g",
           "expiryDate": "2025-06-28",
           "source": "scan"
         }
       }
```

## Data Flow: Ingredient Normalization

```
Input: "Amul Butter 500g"
    │
    ├─ IngredientNormalizer.parseProductString()
    │    │
    │    ├─ Extract quantity with regex: /(\d+(?:\.\d+)?)\s*([a-z]+)?/
    │    │  └─ Match: "500" → quantity = 500, unitStr = "g"
    │    │
    │    ├─ Normalize unit: "g" → "g" (lookup in unitMap)
    │    │
    │    ├─ Clean product name:
    │    │  "amul butter 500g"
    │    │  └─ Remove quantity: "amul butter"
    │    │
    │    ├─ Remove brand names:
    │    │  "amul butter" + regex /\b(amul|britannia|everest)?\b/
    │    │  └─ Result: "butter"
    │    │
    │    ├─ Lookup in ingredientMap:
    │    │  "butter" → "butter" ✓
    │    │
    │    └─ Validate ingredient:
    │       length > 2, not just numbers
    │       └─ Result: VALID ✓
    │
    └─ Output: {
         name: "butter",
         quantity: 500,
         unit: "g"
       }
```

## Module Dependencies

```
app.module.ts (Root)
  │
  ├─ ConfigModule (global)
  │  └─ Loads .env variables
  │
  ├─ DatabaseModule
  │  └─ PrismaService (ORM wrapper)
  │
  ├─ AuthModule
  │  ├─ AuthController
  │  ├─ AuthService
  │  ├─ JwtStrategy
  │  ├─ JwtAuthGuard
  │  └─ depends on: DatabaseModule, JwtModule
  │
  └─ ScanModule
     ├─ ScanController
     ├─ ScanService
     ├─ BarcodeService
     ├─ ImageService
     ├─ IngredientNormalizerService
     └─ depends on: DatabaseModule
```

## Request Lifecycle

```
1. HTTP Request arrives
   ↓
2. CORS check (enabled)
   ↓
3. ValidationPipe (whitelist, forbidNonWhitelisted, transform)
   ↓
4. Route matching
   ↓
5. JwtAuthGuard (if @UseGuards applied)
   ├─ Extract token from Authorization header
   ├─ Verify JWT signature
   ├─ Extract userId, email from payload
   └─ Attach to request.user
   ↓
6. Controller method execution
   ├─ Parse DTO
   ├─ Validate required fields
   └─ Call service
   ↓
7. Service execution (business logic)
   ├─ Database operations via PrismaService
   ├─ External API calls (OpenFoodFacts, Vision)
   └─ Error handling
   ↓
8. Response serialization
   ├─ Transform to DTO (if applicable)
   └─ Serialize to JSON
   ↓
9. HTTP Response (200, 201, 400, 401, 500, etc.)
```

## Database Relationships

```
users (1) ─────────────────────── (N) pantry_items
  └─ id (PK)                        ├─ id (PK)
  └─ email (unique)                 ├─ userId (FK)
  └─ password                       ├─ ingredientName
  └─ name, diet, allergies          ├─ quantity, unit
  └─ createdAt, updatedAt           ├─ expiryDate, source
                                     ├─ confidence
                                     └─ createdAt, updatedAt

users (1) ─────────────────────── (N) pantry_logs
  └─ id (PK)                        ├─ id (PK)
                                    ├─ userId (FK)
                                    ├─ pantryItemId (FK)
                                    ├─ action
                                    ├─ quantityChange
                                    └─ createdAt

users (1) ─────────────────────── (N) scan_logs (analytics)
  └─ id (PK)                        ├─ id (PK)
                                    ├─ userId (FK)
                                    ├─ scanType
                                    ├─ detectedItem
                                    ├─ confidence
                                    ├─ success, error
                                    └─ createdAt

pantry_items (1) ─────────────────────── (N) pantry_logs
  └─ id (PK)                        └─ pantryItemId (FK)
```

## Confidence Scoring

```
Barcode Scan:
  Direct database match → Confidence: 0.9 (HIGH)
  Reasoning: Barcode is unique identifier, very reliable

Image/OCR Scan:
  Text detected via Vision API → Confidence: 0.7 (MEDIUM)
  Reasoning: Requires interpretation, lighting/angle affects accuracy

Manual Entry:
  User input directly → Confidence: 1.0 (CERTAIN)
  Reasoning: User confirms, no external dependencies

Failed Detection:
  No match found → Confidence: 0 (FAILED)
  Reasoning: Fallback to manual entry required
```

---

**Architecture designed for:**
- ✅ Scalability (microservices-ready)
- ✅ Reliability (error handling, fallbacks)
- ✅ Security (JWT, validation, CORS)
- ✅ Performance (efficient queries, caching-ready)
- ✅ Maintainability (modular, type-safe)
