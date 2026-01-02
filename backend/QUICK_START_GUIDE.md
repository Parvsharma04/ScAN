# 🚀 Developer Quick Start - 5 Minutes

## Start Development in 60 Seconds

### 1️⃣ Start Server (10 seconds)
```bash
cd backend
pnpm run start:dev
```

**Expected output:**
```
[Nest] XX:XX:XX     LOG [NestFactory] Starting Nest application...
[Nest] XX:XX:XX     LOG [InstanceLoader] DatabaseModule dependencies initialized
[Nest] XX:XX:XX     LOG [InstanceLoader] AuthModule dependencies initialized
[Nest] XX:XX:XX     LOG [InstanceLoader] ScanModule dependencies initialized
[Nest] XX:XX:XX     LOG [RouterModule] Routes registered
✅ Application is running on: 3000
```

### 2️⃣ Register User (30 seconds)

**Terminal:**
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Test User"
  }' | jq .
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "cuid123...",
    "email": "test@example.com",
    "name": "Test User"
  }
}
```

✅ **Copy the `access_token` value**

### 3️⃣ Scan a Barcode (10 seconds)

**Terminal:**
```bash
# Replace YOUR_TOKEN with actual token from step 2
export TOKEN="YOUR_TOKEN"

curl -X POST http://localhost:3000/scan/barcode \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"barcode": "5901234123457"}' | jq .
```

**Response:**
```json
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

### 4️⃣ Add to Pantry (10 seconds)

**Terminal:**
```bash
curl -X POST http://localhost:3000/scan/pantry/add \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "ingredientName": "butter",
    "quantity": 500,
    "unit": "g",
    "source": "scan"
  }' | jq .
```

**Response:**
```json
{
  "success": true,
  "pantryItem": {
    "id": "item123...",
    "ingredientName": "butter",
    "quantity": 500,
    "unit": "g",
    "source": "scan"
  }
}
```

### 5️⃣ View Pantry (5 seconds)

**Terminal:**
```bash
curl -X GET http://localhost:3000/scan/pantry \
  -H "Authorization: Bearer $TOKEN" | jq .
```

**Response:**
```json
[
  {
    "id": "item123...",
    "ingredientName": "butter",
    "quantity": 500,
    "unit": "g",
    "expiryDate": null,
    "source": "scan",
    "createdAt": "2025-12-28T...",
    "updatedAt": "2025-12-28T..."
  }
]
```

---

## 🎯 Common Operations

### Register Multiple Users
```bash
for i in {1..3}; do
  curl -X POST http://localhost:3000/auth/register \
    -H "Content-Type: application/json" \
    -d "{
      \"email\": \"user$i@test.com\",
      \"password\": \"pass123\",
      \"name\": \"User $i\"
    }"
done
```

### Test Different Barcodes
```bash
# Butter
barcode="5901234123457"

# Coca-Cola
barcode="5010277025891"

# Ketchup
barcode="8711000954546"

curl -X POST http://localhost:3000/scan/barcode \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"barcode\": \"$barcode\"}" | jq .
```

### Manual Ingredient Entry (No Barcode Match)
```bash
curl -X POST http://localhost:3000/scan/barcode \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "barcode": "0000000000000",
    "manualIngredient": "olive oil 250ml"
  }' | jq .
```

### Consume Items from Pantry
```bash
# Get item ID first
ITEM_ID="item123"

curl -X PATCH http://localhost:3000/scan/pantry/$ITEM_ID \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "quantityChange": -100,
    "action": "consume"
  }' | jq .
```

### Delete Item from Pantry
```bash
curl -X DELETE http://localhost:3000/scan/pantry/$ITEM_ID \
  -H "Authorization: Bearer $TOKEN"
```

---

## 🔧 Useful Commands

### View All Files Created
```bash
ls -la src/auth src/scan src/database
cat prisma/schema.prisma
```

### Check Environment
```bash
cat .env
```

### View Build Output
```bash
pnpm run build
```

### Run Tests (Future)
```bash
pnpm run test
pnpm run test:cov
```

### Format Code
```bash
pnpm run format
```

### Lint Code
```bash
pnpm run lint
```

---

## 🛠️ Troubleshooting

### Port 3000 Already In Use
```bash
# Use different port
PORT=3001 pnpm run start:dev

# Or kill existing process
lsof -ti:3000 | xargs kill -9  # macOS/Linux
netstat -ano | findstr :3000   # Windows (find PID)
taskkill /PID <PID> /F         # Windows (kill it)
```

### Database Error
```bash
# Reset SQLite database
rm -f dev.db
pnpm run start:dev
```

### "Cannot find module" Error
```bash
rm -rf node_modules .pnpm-store
pnpm install
pnpm run build
```

### Vision API Not Working
- Set `GOOGLE_APPLICATION_CREDENTIALS` environment variable
- Or provide Vision API key in `.env`
- Scan with barcode instead (doesn't need Vision API)

---

## 📱 Testing in Postman

### 1. Import Base URL
```
http://localhost:3000
```

### 2. Create Variables
```
{{access_token}} - Paste JWT token from register response
{{base_url}} - http://localhost:3000
{{barcode}} - 5901234123457
```

### 3. Create Requests

**Register:**
```
POST {{base_url}}/auth/register
Body (JSON):
{
  "email": "postman@test.com",
  "password": "pass123",
  "name": "Postman User"
}
```

**Scan:**
```
POST {{base_url}}/scan/barcode
Headers: Authorization: Bearer {{access_token}}
Body (JSON):
{
  "barcode": "{{barcode}}"
}
```

**Get Pantry:**
```
GET {{base_url}}/scan/pantry
Headers: Authorization: Bearer {{access_token}}
```

---

## 🐛 Debug Tips

### Enable Verbose Logging
```bash
DEBUG=* pnpm run start:dev
```

### Check Database Schema
```bash
cat prisma/schema.prisma
```

### View API Response Details
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"pass123","name":"Test"}' \
  -v  # Verbose - shows headers, response details
```

### Format JSON Output
```bash
curl ... | jq .  # Pretty print JSON
curl ... | jq '.user'  # Extract specific field
```

---

## 📊 Quick Reference

| Task | Command |
|------|---------|
| Start server | `pnpm run start:dev` |
| Build | `pnpm run build` |
| Format code | `pnpm run format` |
| Lint code | `pnpm run lint` |
| Test | `pnpm run test` |
| Coverage | `pnpm run test:cov` |

---

## 📚 Next Steps

### Read This (5 min)
```
1. QUICK_REFERENCE.md - API reference
2. ARCHITECTURE.md - System design
```

### Do This (15 min)
```
1. Start server
2. Test all 10 API endpoints
3. Try different barcodes
4. Add multiple items to pantry
```

### Build This (1-2 hours)
```
1. Connect mobile app
2. Test with real barcode scanner
3. Test image scanning
```

---

## ✨ Success Indicators

✅ Server starts without errors
✅ Register endpoint works
✅ Can get JWT token
✅ Scan endpoint returns ingredient
✅ Add to pantry works
✅ List pantry items works
✅ All 10 endpoints operational

---

## 🎉 You're Ready!

The backend is **fully functional** and waiting for you to:

1. **Build a mobile app** (Flutter/React Native)
2. **Add recipe engine** (LLM-based)
3. **Deploy to production** (Fly.io/Render/AWS)
4. **Scale to millions of users** 🚀

---

**Happy coding! 🎉**

Questions? Check:
- `SCANNING_GUIDE.md` - Complete guide
- `ARCHITECTURE.md` - System design
- `CHECKLIST.md` - Feature list
