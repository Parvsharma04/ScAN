# ScAN Backend - Scanning Module Implementation Guide

## ✅ Completed Implementation

You now have a fully functional **Barcode & Image Scanning module** for ScAN with the following components:

### 📦 Modules Implemented

1. **Authentication Module** (`src/auth/`)
   - User registration & login
   - JWT token generation
   - Protected routes via `JwtAuthGuard`
   - Password hashing with bcrypt

2. **Scanning Module** (`src/scan/`)
   - Barcode scanning via OpenFoodFacts API
   - Image/OCR scanning via Google Cloud Vision API
   - Ingredient name normalization (70+ common food items)
   - Pantry item management (add, update, delete, consume)

3. **Database Layer** (`src/database/`)
   - Prisma ORM setup with SQLite (MVP)
   - Database schema with relations:
     - `users` - User accounts and preferences
     - `pantry_items` - Normalized ingredient inventory
     - `pantry_logs` - Consumption/action history
     - `scan_logs` - Scan attempt tracking

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- pnpm (or npm/yarn)
- Google Cloud Vision API key (optional, for image scanning)

### Installation

```bash
cd backend
pnpm install
```

### Environment Setup

Update `.env` file (already created):

```env
DATABASE_URL="file:./dev.db"                    # SQLite (use file: for dev, postgresql:// for prod)
JWT_SECRET="your-super-secret-key"              # Change in production
GOOGLE_CLOUD_PROJECT_ID="your-gcp-project"      # For Vision API
GOOGLE_CLOUD_VISION_KEY="your-api-key"          # Optional, for image scanning
```

### Run the Application

```bash
# Development (with hot reload)
pnpm run start:dev

# Production build
pnpm run build
pnpm run start:prod

# Run on specific port
PORT=3001 pnpm run start:dev
```

The API will be available at `http://localhost:3000`

---

## 📚 API Endpoints

### Authentication

#### Register User
```bash
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepassword123",
  "name": "John Doe"
}

Response:
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "cuid-123...",
    "email": "user@example.com",
    "name": "John Doe"
  }
}
```

#### Login
```bash
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepassword123"
}
```

#### Get Current User
```bash
GET /auth/me
Authorization: Bearer <access_token>
```

---

### Scanning

#### Scan Barcode
```bash
POST /scan/barcode
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "barcode": "5901234123457",
  "manualIngredient": ""  # Optional: override detection
}

Response:
{
  "success": true,
  "ingredient": {
    "name": "butter",
    "quantity": 500,
    "unit": "g",
    "confidence": 0.9
  },
  "raw_detection": {
    "product_name": "Amul Butter 500g",
    "brands": "Amul",
    ...
  }
}
```

#### Scan Image (OCR)
```bash
POST /scan/image
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "imageBase64": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAY...",
  "manualIngredient": ""  # Optional: override detection
}
```

---

### Pantry Management

#### Add Item to Pantry
```bash
POST /scan/pantry/add
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "ingredientName": "butter",
  "quantity": 500,
  "unit": "g",
  "expiryDate": "2025-06-28T00:00:00Z",  # Optional
  "source": "scan",                       # "scan" or "manual"
  "confidence": 0.9
}

Response:
{
  "success": true,
  "pantryItem": {
    "id": "item-123",
    "ingredientName": "butter",
    "quantity": 500,
    "unit": "g",
    "expiryDate": "2025-06-28T00:00:00Z",
    "source": "scan"
  }
}
```

#### Get All Pantry Items
```bash
GET /scan/pantry
Authorization: Bearer <access_token>

Response: Array of pantry items
```

#### Update Pantry Item (Consume/Adjust)
```bash
PATCH /scan/pantry/:id
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "quantityChange": -250,    # Negative for consume, positive for adjust
  "action": "consume"         # "consume", "adjust", or "expire"
}
```

#### Delete Pantry Item
```bash
DELETE /scan/pantry/:id
Authorization: Bearer <access_token>
```

---

## 🔍 How Scanning Works

### Barcode Scanning Flow

1. **User scans barcode** → Backend receives barcode number
2. **OpenFoodFacts API lookup** → Retrieves product name, quantity, categories
3. **Ingredient normalization** → Maps "Amul Butter 500g" → `{name: "butter", quantity: 500, unit: "g"}`
4. **Confidence scoring** → Barcode matches = 0.9 confidence
5. **Response** → Returns normalized ingredient to frontend
6. **User adds to pantry** → Stores in database, creates log entry

### Image Scanning Flow

1. **User captures image** → Base64 encoded image sent to backend
2. **Google Cloud Vision API** → Performs OCR text detection + label detection
3. **Text extraction** → Extracts product label text
4. **Ingredient parsing** → Normalizes extracted text
5. **Confidence scoring** → Image matches = 0.7 confidence (lower than barcode)
6. **Response** → Returns detected ingredient

### Ingredient Normalization

The system normalizes ingredient names using a smart mapper:

- Handles variations: "ghee" = "clarified butter" = "ghee" ✓
- Removes brand names: "Amul Butter" → "butter"
- Removes packaging info: "butter packet" → "butter"
- Extracts quantities: "Butter 500g" → `{quantity: 500, unit: "g"}`
- Supports 70+ common ingredients across categories:
  - Oils, dairy, spices, vegetables, proteins, grains, condiments, fruits

**Supports Units:** `g`, `kg`, `ml`, `l`, `tsp`, `tbsp`, `pcs`, `cup`

---

## 📊 Data Models

### User
```typescript
{
  id: string (cuid)
  email: string (unique)
  password: string (hashed with bcrypt)
  name?: string
  diet?: string          // "vegan" | "vegetarian" | "non-veg"
  allergies: string[]    // e.g., ["nuts", "dairy"]
  cuisinePreference: string[]
  createdAt: DateTime
  updatedAt: DateTime
}
```

### PantryItem
```typescript
{
  id: string (cuid)
  userId: string (foreign key)
  ingredientName: string (normalized, unique per user)
  quantity: number
  unit: string           // "g", "ml", "pcs", etc.
  expiryDate?: DateTime
  source: string        // "scan" | "manual"
  confidence?: number   // 0-1
  createdAt: DateTime
  updatedAt: DateTime
}
```

### PantryLog
```typescript
{
  id: string (cuid)
  userId: string
  pantryItemId: string
  action: string        // "add" | "consume" | "expire" | "adjust"
  quantityChange: number
  reason?: string
  createdAt: DateTime
}
```

### ScanLog (Analytics)
```typescript
{
  id: string
  userId: string
  scanType: string      // "barcode" | "image"
  rawInput: string      // barcode or image data (truncated)
  detectedItem?: string // extracted ingredient name
  confidence?: number
  success: boolean
  error?: string
  createdAt: DateTime
}
```

---

## 🔒 Security Features

- ✅ **Password Hashing** - bcrypt with salt (10 rounds)
- ✅ **JWT Authentication** - 24-hour expiry
- ✅ **Input Validation** - class-validator with DTOs
- ✅ **Authorization Guards** - Protected routes
- ✅ **CORS Enabled** - For mobile/web clients
- ✅ **No Secrets in Code** - Environment variables only

**Production Checklist:**
- [ ] Change `JWT_SECRET` to strong random value
- [ ] Use PostgreSQL instead of SQLite
- [ ] Enable HTTPS
- [ ] Set up proper logging
- [ ] Add rate limiting
- [ ] Configure CORS for your domain

---

## 🛠️ Project Structure

```
backend/
├── src/
│   ├── auth/
│   │   ├── auth.controller.ts       # Login/register endpoints
│   │   ├── auth.service.ts          # Auth business logic
│   │   ├── jwt.strategy.ts          # JWT passport strategy
│   │   ├── jwt-auth.guard.ts        # Route protection
│   │   ├── auth.module.ts           # Module definition
│   │   └── dtos/
│   │       └── auth.dto.ts
│   │
│   ├── scan/
│   │   ├── scan.controller.ts       # Scan endpoints
│   │   ├── scan.service.ts          # Scan orchestration
│   │   ├── barcode.service.ts       # Barcode scanning (OpenFoodFacts)
│   │   ├── image.service.ts         # Image OCR scanning (Vision API)
│   │   ├── ingredient-normalizer.service.ts  # Ingredient parsing
│   │   ├── scan.module.ts           # Module definition
│   │   └── dtos/
│   │       └── scan.dto.ts
│   │
│   ├── database/
│   │   ├── prisma.service.ts        # Prisma client wrapper
│   │   └── database.module.ts
│   │
│   ├── app.module.ts                # Root module
│   ├── app.controller.ts            # Health check
│   ├── app.service.ts
│   └── main.ts                      # Entry point
│
├── prisma/
│   └── schema.prisma                # Database schema
│
├── .env                             # Environment variables
├── package.json
├── tsconfig.json
├── nest-cli.json
└── README.md
```

---

## 🧪 Testing the API

### With cURL

```bash
# Register
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Test User"
  }'

# Copy the access_token from response

# Scan barcode
curl -X POST http://localhost:3000/scan/barcode \
  -H "Authorization: Bearer <your_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "barcode": "5901234123457"
  }'
```

### With Postman

1. Create collection "ScAN API"
2. Add request: POST → `http://localhost:3000/auth/register`
3. Body → JSON:
   ```json
   {
     "email": "test@example.com",
     "password": "password123",
     "name": "Test User"
   }
   ```
4. Send → Copy `access_token`
5. New request: POST → `http://localhost:3000/scan/barcode`
6. Headers → Add `Authorization: Bearer <access_token>`
7. Body → JSON:
   ```json
   {
     "barcode": "5901234123457"
   }
   ```

---

## 📱 Frontend Integration

### Example React Integration

```typescript
// auth.hook.ts
const useAuth = () => {
  const [token, setToken] = useState<string | null>(
    localStorage.getItem('auth_token')
  );

  const register = async (email: string, password: string, name: string) => {
    const res = await fetch('/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name }),
    });
    const data = await res.json();
    localStorage.setItem('auth_token', data.access_token);
    setToken(data.access_token);
    return data;
  };

  return { token, register };
};

// scan.component.tsx
const ScanComponent = ({ token }: { token: string }) => {
  const scanBarcode = async (barcode: string) => {
    const res = await fetch('/scan/barcode', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ barcode }),
    });
    return res.json();
  };

  return (
    <button onClick={() => scanBarcode('5901234123457')}>
      Scan Barcode
    </button>
  );
};
```

---

## 🔄 Next Steps (Post-MVP)

1. **Recipe Recommendation Engine**
   - LLM-based recipe generation
   - Match recipes to pantry items
   - Missing ingredient suggestions

2. **Quick-Commerce Integration**
   - Zepto, Swiggy Instamart, Blinkit API
   - One-click shopping for missing items
   - Real-time pricing

3. **Mobile App**
   - Flutter or React Native
   - Offline barcode scanning
   - Push notifications for expiry alerts

4. **Advanced Features**
   - Meal planning
   - Nutrition tracking
   - Shared pantry (family)
   - ML model for ingredient detection

5. **Production Migration**
   - PostgreSQL deployment
   - Docker containerization
   - CI/CD pipeline
   - Monitoring & analytics

---

## 🐛 Troubleshooting

### "Vision API not configured"
- Ensure `GOOGLE_APPLICATION_CREDENTIALS` env var is set
- Or configure through GCP console

### Barcode not found
- OpenFoodFacts only has ~2M products
- Try manual entry for rare/local products
- Falls back gracefully with error message

### Build errors with Prisma
- Run: `pnpm exec prisma generate`
- Delete `node_modules/.prisma` and `pnpm install`

### Port already in use
- Change port: `PORT=3001 pnpm run start:dev`
- Or kill existing process on port 3000

---

## 📞 Support

For issues or questions:
- Check logs: `pnpm run start:dev` (verbose output)
- Review API responses for error details
- Validate request DTOs match schema
- Check `.env` configuration

---

## ✨ Key Features Implemented

✅ User authentication with JWT
✅ Barcode scanning via OpenFoodFacts
✅ Image OCR via Google Cloud Vision
✅ Ingredient name normalization (70+ items)
✅ Pantry inventory management
✅ Consumption tracking with logs
✅ Error handling & validation
✅ CORS enabled
✅ TypeScript type safety
✅ SQLite for MVP, ready for PostgreSQL

**You're ready to start scanning! 🎉**
