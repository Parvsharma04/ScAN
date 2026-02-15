import {
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { randomBytes } from 'crypto';

@Injectable()
export class FavoriteService {
    constructor(private prisma: PrismaService) { }

    /**
     * Add a recipe to user's favorites
     */
    async addFavorite(userId: string, recipeId: string) {
        // Verify recipe exists
        const recipe = await this.prisma.recipeCache.findUnique({
            where: { id: recipeId },
        });

        if (!recipe) {
            throw new NotFoundException('Recipe not found');
        }

        // Check if already favorited
        const existing = await this.prisma.recipeFavorite.findUnique({
            where: {
                userId_recipeId: { userId, recipeId },
            },
        });

        if (existing) {
            throw new ConflictException('Recipe is already in favorites');
        }

        const favorite = await this.prisma.recipeFavorite.create({
            data: { userId, recipeId },
            include: {
                recipe: {
                    select: {
                        id: true,
                        recipeName: true,
                        description: true,
                        prepTime: true,
                        cookTime: true,
                        difficulty: true,
                        cuisine: true,
                        mealType: true,
                        tags: true,
                        vegetarian: true,
                        vegan: true,
                    },
                },
            },
        });

        return favorite;
    }

    /**
     * Remove a recipe from user's favorites
     */
    async removeFavorite(userId: string, recipeId: string) {
        const existing = await this.prisma.recipeFavorite.findUnique({
            where: {
                userId_recipeId: { userId, recipeId },
            },
        });

        if (!existing) {
            throw new NotFoundException('Recipe is not in favorites');
        }

        await this.prisma.recipeFavorite.delete({
            where: {
                userId_recipeId: { userId, recipeId },
            },
        });

        return { message: 'Recipe removed from favorites' };
    }

    /**
     * Get all favorites for a user
     */
    async getFavorites(userId: string) {
        const favorites = await this.prisma.recipeFavorite.findMany({
            where: { userId },
            include: {
                recipe: {
                    select: {
                        id: true,
                        recipeName: true,
                        description: true,
                        prepTime: true,
                        cookTime: true,
                        servings: true,
                        difficulty: true,
                        cuisine: true,
                        mealType: true,
                        ingredientsUsed: true,
                        missingIngredients: true,
                        tags: true,
                        instructions: true,
                        vegetarian: true,
                        vegan: true,
                        glutenFree: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        return {
            favorites: favorites.map((f) => ({
                id: f.id,
                favoritedAt: f.createdAt,
                recipe: f.recipe,
            })),
            total: favorites.length,
        };
    }

    /**
     * Check if a recipe is favorited by a user
     */
    async isFavorite(userId: string, recipeId: string): Promise<boolean> {
        const existing = await this.prisma.recipeFavorite.findUnique({
            where: {
                userId_recipeId: { userId, recipeId },
            },
        });

        return !!existing;
    }

    /**
     * Generate a share link for a recipe
     */
    async createShareLink(
        recipeId: string,
        sharedBy: string,
        platform?: string,
    ) {
        // Verify recipe exists
        const recipe = await this.prisma.recipeCache.findUnique({
            where: { id: recipeId },
        });

        if (!recipe) {
            throw new NotFoundException('Recipe not found');
        }

        // Generate unique share token
        const shareToken = randomBytes(16).toString('hex');

        const share = await this.prisma.recipeShare.create({
            data: {
                recipeId,
                sharedBy,
                shareToken,
                platform: platform || 'link',
                expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
            },
        });

        return {
            shareToken: share.shareToken,
            shareUrl: `https://scan.app/recipe/${share.shareToken}`,
            expiresAt: share.expiresAt,
        };
    }

    /**
     * Get a shared recipe by token
     */
    async getSharedRecipe(shareToken: string) {
        const share = await this.prisma.recipeShare.findUnique({
            where: { shareToken },
        });

        if (!share) {
            throw new NotFoundException('Share link not found or expired');
        }

        if (share.expiresAt && share.expiresAt < new Date()) {
            throw new NotFoundException('Share link has expired');
        }

        // Increment click count
        await this.prisma.recipeShare.update({
            where: { shareToken },
            data: { clickCount: { increment: 1 } },
        });

        const recipe = await this.prisma.recipeCache.findUnique({
            where: { id: share.recipeId },
            select: {
                id: true,
                recipeName: true,
                description: true,
                prepTime: true,
                cookTime: true,
                servings: true,
                difficulty: true,
                cuisine: true,
                mealType: true,
                ingredientsUsed: true,
                tags: true,
                instructions: true,
                vegetarian: true,
                vegan: true,
                glutenFree: true,
            },
        });

        if (!recipe) {
            throw new NotFoundException('Recipe no longer exists');
        }

        return recipe;
    }
}
