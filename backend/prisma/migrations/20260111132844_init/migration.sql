-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT,
    "diet" TEXT,
    "allergies" JSONB NOT NULL DEFAULT '[]',
    "cuisinePreference" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pantry_items" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ingredientName" TEXT NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL,
    "expiryDate" TIMESTAMP(3),
    "source" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pantry_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pantry_logs" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "pantryItemId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "quantityChange" DOUBLE PRECISION NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pantry_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scan_logs" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "scanType" TEXT NOT NULL,
    "rawInput" TEXT NOT NULL,
    "detectedItem" TEXT,
    "confidence" DOUBLE PRECISION,
    "normalized" TEXT,
    "success" BOOLEAN NOT NULL DEFAULT false,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scan_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recipe_cache" (
    "id" TEXT NOT NULL,
    "recipeSignature" TEXT NOT NULL,
    "recipeName" TEXT NOT NULL,
    "description" TEXT,
    "prepTime" INTEGER NOT NULL,
    "cookTime" INTEGER,
    "servings" INTEGER DEFAULT 2,
    "difficulty" TEXT NOT NULL,
    "cuisine" TEXT,
    "ingredientsUsed" JSONB NOT NULL,
    "missingIngredients" JSONB NOT NULL,
    "tags" JSONB NOT NULL,
    "instructions" TEXT NOT NULL,
    "recipePayload" JSONB NOT NULL,
    "llmModel" TEXT NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "vegetarian" BOOLEAN NOT NULL DEFAULT false,
    "vegan" BOOLEAN NOT NULL DEFAULT false,
    "glutenFree" BOOLEAN NOT NULL DEFAULT false,
    "missedIngredientsCount" INTEGER NOT NULL DEFAULT 0,
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 0.8,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "hitCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "recipe_cache_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recipe_requests" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dishType" TEXT,
    "ethnicity" TEXT,
    "ingredients" JSONB NOT NULL DEFAULT '[]',
    "constraints" JSONB NOT NULL DEFAULT '[]',
    "recipeSignature" TEXT NOT NULL,
    "cachedRecipesUsed" BOOLEAN NOT NULL DEFAULT false,
    "llmCalled" BOOLEAN NOT NULL DEFAULT false,
    "responseCount" INTEGER NOT NULL DEFAULT 0,
    "userFeedback" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recipe_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ingredient_master" (
    "id" TEXT NOT NULL,
    "canonicalName" TEXT NOT NULL,
    "aliases" JSONB NOT NULL DEFAULT '[]',
    "category" TEXT NOT NULL,
    "vegCategory" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ingredient_master_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "pantry_items_userId_idx" ON "pantry_items"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "pantry_items_userId_ingredientName_key" ON "pantry_items"("userId", "ingredientName");

-- CreateIndex
CREATE INDEX "pantry_logs_userId_idx" ON "pantry_logs"("userId");

-- CreateIndex
CREATE INDEX "pantry_logs_pantryItemId_idx" ON "pantry_logs"("pantryItemId");

-- CreateIndex
CREATE INDEX "scan_logs_userId_idx" ON "scan_logs"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "recipe_cache_recipeSignature_key" ON "recipe_cache"("recipeSignature");

-- CreateIndex
CREATE INDEX "recipe_cache_cuisine_idx" ON "recipe_cache"("cuisine");

-- CreateIndex
CREATE INDEX "recipe_cache_difficulty_idx" ON "recipe_cache"("difficulty");

-- CreateIndex
CREATE INDEX "recipe_cache_tags_idx" ON "recipe_cache"("tags");

-- CreateIndex
CREATE INDEX "recipe_cache_expiresAt_idx" ON "recipe_cache"("expiresAt");

-- CreateIndex
CREATE INDEX "recipe_requests_userId_idx" ON "recipe_requests"("userId");

-- CreateIndex
CREATE INDEX "recipe_requests_recipeSignature_idx" ON "recipe_requests"("recipeSignature");

-- CreateIndex
CREATE UNIQUE INDEX "ingredient_master_canonicalName_key" ON "ingredient_master"("canonicalName");

-- CreateIndex
CREATE INDEX "ingredient_master_category_idx" ON "ingredient_master"("category");

-- AddForeignKey
ALTER TABLE "pantry_items" ADD CONSTRAINT "pantry_items_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pantry_logs" ADD CONSTRAINT "pantry_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pantry_logs" ADD CONSTRAINT "pantry_logs_pantryItemId_fkey" FOREIGN KEY ("pantryItemId") REFERENCES "pantry_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
