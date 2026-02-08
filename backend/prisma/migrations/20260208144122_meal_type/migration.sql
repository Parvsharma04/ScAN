-- AlterTable
ALTER TABLE "recipe_cache" ADD COLUMN     "mealType" TEXT;

-- CreateIndex
CREATE INDEX "recipe_cache_mealType_idx" ON "recipe_cache"("mealType");
