# JSON Standardization Guide

## Overview

The ScAN project has been standardized to use JSON for all array fields in the Prisma schema and throughout the codebase. This document outlines the changes made and the best practices to follow.

## Database Schema (Prisma)

All array-like fields are stored as JSON in the database:

### User Model
- `allergies: Json` - User's dietary allergies (e.g., ["nuts", "shellfish"])
- `cuisinePreference: Json` - User's preferred cuisines (e.g., ["italian", "indian"])

### Recipe Tables
- `RecipeCache.ingredientsUsed` - JSON array of ingredients used
- `RecipeCache.missingIngredients` - JSON array of missing ingredients
- `RecipeCache.tags` - JSON array of recipe tags
- `RecipeRequest.ingredients` - JSON array of user's pantry ingredients
- `RecipeRequest.constraints` - JSON array of dietary constraints
- `IngredientMaster.aliases` - JSON array of ingredient aliases

### Audit Tables
- `PantryLog` - Legacy logging (no JSON arrays)
- `ScanLog` - Legacy logging (no JSON arrays)

## Type Safety in Services

### Pattern: Union Types

All methods that accept array inputs should use union types to handle both:
1. **TypeScript arrays** (for internal passing)
2. **JSON objects** (from Prisma ORM)

```typescript
// ✅ CORRECT: Accept both types
async method(items: string[] | any[]): Promise<void> {
  const itemsArray = Array.isArray(items) ? items : [];
  // Now work with itemsArray as a normal array
}

// ❌ WRONG: Only accept string arrays
async method(items: string[]): Promise<void> {
  // Will fail if JSON is passed from Prisma
}
```

### Pattern: JSON Parsing

When receiving JSON from Prisma:

```typescript
// ✅ CORRECT: Check and convert
const data = record.jsonField; // Could be any[] or object
const arrayData = Array.isArray(data) ? data : [];

// ❌ WRONG: Assume it's always an array
const arrayData = record.jsonField as string[]; // Type assertion without validation
```

## Updated Files

### DTOs (Request/Response Validation)

**File: `src/recipe/dtos/recipe.dto.ts`**

```typescript
// GenerateRecipeDto
dietaryRestrictions?: any[]; // Accepts JSON array from frontend or internal

// RecipeResponse
ingredientsUsed: any[]; // Returns JSON from database
missingIngredients: any[]; // Returns JSON from database
tags: any[]; // Returns JSON from database
```

### Services

#### Recipe Signature Service (`src/recipe/recipe-signature.service.ts`)

```typescript
generateSignature(
  ingredientIds: string[],
  dishType: string | null,
  ethnicity: string | null,
  dietaryRestrictions: string[] | any[] = [], // Accepts both types
): string {
  const restrictionsArray = Array.isArray(dietaryRestrictions)
    ? (dietaryRestrictions as any[])
    : [];
  // Process array...
}

normalizeDietaryRestrictions(restrictions: string[] | any[]): string[] {
  const restrictionsArray = Array.isArray(restrictions)
    ? (restrictions as any[])
    : [];
  // Normalize and return string[]
}
```

#### Recipe LLM Service (`src/recipe/recipe-llm.service.ts`)

```typescript
async generateRecipes(
  availableIngredients: string[],
  dishType: string | null,
  ethnicity: string | null,
  dietaryRestrictions: string[] | any[] = [], // Accepts both types
): Promise<LLMRecipeResponse> {
  const restrictionsArray = Array.isArray(dietaryRestrictions)
    ? (dietaryRestrictions as any[])
    : [];
  // Generate recipes...
}
```

## Runtime Behavior

### From Prisma ORM

When you query a Prisma model with JSON fields, they are returned as JavaScript objects/arrays:

```typescript
const user = await prisma.user.findUnique({
  where: { id: 'user-1' },
});

// user.allergies is already an array or object
// No parsing needed - Prisma handles it automatically
typeof user.allergies === 'object'; // true
Array.isArray(user.allergies); // true if stored as array
```

### Type Casting Safety

Always validate before casting:

```typescript
// ✅ CORRECT
const tags = cachedRecipe.tags;
if (Array.isArray(tags)) {
  tags.forEach(tag => console.log(tag));
}

// ⚠️ RISKY: Type assertion without validation
const tags = cachedRecipe.tags as string[];
// Might fail if Prisma returns null or different type
```

## Best Practices

1. **Use `string[] | any[]` for method parameters** that might receive JSON
2. **Always check `Array.isArray()` before processing** JSON fields from Prisma
3. **Convert to native array** with: `const arr = Array.isArray(data) ? data : [];`
4. **Let Prisma handle serialization** - don't manually stringify/parse JSON fields
5. **Document which fields are JSON** in your service with comments

## Migration Path

If adding new array fields to User or other models:

```prisma
// OLD (TypeScript array, not stored in DB)
name: string[];

// NEW (JSON stored in database)
name: Json @default("[]");
```

Then update service methods:

```typescript
// Before
async getNames(userId: string): Promise<string[]>

// After
async getNames(userId: string): Promise<any[]> {
  const user = await this.prisma.user.findUnique(...);
  return Array.isArray(user.name) ? user.name : [];
}
```

## Testing

When testing services that use JSON:

```typescript
// Mock JSON data as Prisma would return it
const mockRecipe = {
  id: 'recipe-1',
  tags: ['vegetarian', 'quick'], // Already an array
  ingredients: ['tomato', 'basil'],
};

// No need to stringify - use as-is
const result = service.processRecipe(mockRecipe);
```

## Performance Considerations

- **No parsing overhead**: Prisma returns parsed JSON objects directly
- **Efficient queries**: JSON array operations use database-native functions
- **Index support**: Fields like `tags` are indexed for fast lookups

## References

- [Prisma JSON Type Documentation](https://www.prisma.io/docs/reference/api-reference/prisma-schema-reference#json)
- [Prisma Best Practices](https://www.prisma.io/docs/guides/database/best-practices)
