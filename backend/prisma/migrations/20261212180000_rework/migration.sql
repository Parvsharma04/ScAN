-- DropForeignKey
ALTER TABLE "shopping_lists" DROP CONSTRAINT "shopping_lists_userId_fkey";

-- AlterTable
ALTER TABLE "users" DROP COLUMN "ethnicity",
ADD COLUMN     "isGuest" BOOLEAN NOT NULL DEFAULT false;

-- DropTable
DROP TABLE "recipe_shares";

-- CreateIndex
CREATE INDEX "shopping_items_listId_idx" ON "shopping_items"("listId");

-- AddForeignKey
ALTER TABLE "shopping_lists" ADD CONSTRAINT "shopping_lists_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

