-- CreateTable
CREATE TABLE "product_cache" (
    "id" TEXT NOT NULL,
    "barcode" TEXT NOT NULL,
    "productName" TEXT NOT NULL,
    "brand" TEXT,
    "category" TEXT,
    "quantity" TEXT,
    "imageUrl" TEXT,
    "source" TEXT NOT NULL DEFAULT 'openfoodfacts',
    "rawData" JSONB,
    "hitCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_cache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "product_cache_barcode_key" ON "product_cache"("barcode");

-- CreateIndex
CREATE INDEX "product_cache_barcode_idx" ON "product_cache"("barcode");

-- CreateIndex
CREATE INDEX "product_cache_productName_idx" ON "product_cache"("productName");
