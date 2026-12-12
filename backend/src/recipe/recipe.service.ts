import {
  BadGatewayException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PantryItem, Prisma, RecipeCache } from '@prisma/client';
import { findConflicts } from '../common/allergens';
import { findPantryMatch, isStaple, isUseSoon } from '../common/ingredients';
import { PrismaService } from '../database/prisma.service';
import { LlmService } from '../llm/llm.service';
import {
  GenerateRecipesDto,
  MEAL_TYPES,
  RecipeListResponse,
  RecipeResponse,
} from './dtos/recipe.dto';
import { ImageSearchService } from './image-search.service';
import {
  buildRecipePrompt,
  PROMPT_VERSION,
  PromptInput,
  RECIPE_COUNT,
  recipeSignature,
  SYSTEM_PROMPT,
} from './recipe-prompt';

/** A recipe as the LLM described it, after basic cleanup. */
interface DraftRecipe {
  name: string;
  description: string;
  prepTime: number;
  cookTime: number;
  servings: number;
  difficulty: string;
  mealType: string;
  cuisine: string | null;
  ingredients: { name: string; amount: string }[];
  steps: string[];
  tips: string[];
}

/** What we need to know about the user to personalise and check recipes. */
interface UserContext {
  diet: string | null;
  allergies: string[];
  cuisines: string[];
  servings: number;
  pantry: PantryItem[];
  favoriteIds: Set<string>;
}

const CACHE_DAYS = 7;

const asStrings = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((v): v is string => typeof v === 'string' && v.trim() !== '')
    : [];

/** The value if it's a string, otherwise an empty string. */
const asText = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

const clampInt = (
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/** Pulls the first JSON object out of an LLM reply, even if it's wrapped in ``` fences. */
export function parseJsonObject(text: string): unknown {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('No JSON object in reply');
  return JSON.parse(text.slice(start, end + 1));
}

/** Validates one recipe from the LLM. Returns null if it's unusable. */
export function toDraft(raw: unknown): DraftRecipe | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const name = typeof r.name === 'string' ? r.name.trim() : '';

  const ingredients = (Array.isArray(r.ingredients) ? r.ingredients : [])
    .map((i: unknown) => {
      if (typeof i === 'string') return { name: i.trim(), amount: '' };
      const o = (i ?? {}) as Record<string, unknown>;
      return {
        name: typeof o.name === 'string' ? o.name.trim() : '',
        amount: typeof o.amount === 'string' ? o.amount.trim() : '',
      };
    })
    .filter((i) => i.name.length > 0);

  const steps = asStrings(r.steps).map((s) =>
    s.replace(/^\s*(step\s*)?\d+[.):]\s*/i, '').trim(),
  );

  if (!name || ingredients.length === 0 || steps.length === 0) return null;

  const mealType = asText(r.mealType).toLowerCase().replace(/s$/, '');
  return {
    name,
    description: typeof r.description === 'string' ? r.description.trim() : '',
    prepTime: clampInt(r.prepTime, 0, 600, 10),
    cookTime: clampInt(r.cookTime, 0, 600, 0),
    servings: clampInt(r.servings, 1, 20, 2),
    difficulty: ['easy', 'medium', 'hard'].includes(String(r.difficulty))
      ? String(r.difficulty)
      : 'medium',
    mealType: (MEAL_TYPES as readonly string[]).includes(mealType)
      ? mealType
      : 'dinner',
    cuisine:
      typeof r.cuisine === 'string' && r.cuisine.trim()
        ? r.cuisine.trim().toLowerCase()
        : null,
    ingredients,
    steps,
    tips: asStrings(r.tips),
  };
}

@Injectable()
export class RecipeService {
  private readonly logger = new Logger('Recipes');

  constructor(
    private readonly prisma: PrismaService,
    private readonly llm: LlmService,
    private readonly images: ImageSearchService,
  ) {}

  /**
   * Suggests recipes for the user's pantry. Results are cached by pantry + preferences,
   * so reopening the Cook tab is instant until something changes.
   */
  async suggest(
    userId: string,
    dto: GenerateRecipesDto,
  ): Promise<RecipeListResponse> {
    const ctx = await this.loadContext(userId);
    const input: PromptInput = {
      pantry: ctx.pantry.map((p) => p.ingredientName),
      useSoon: ctx.pantry
        .filter((p) => isUseSoon(p.expiryDate))
        .map((p) => p.ingredientName),
      diet: ctx.diet,
      allergies: ctx.allergies,
      cuisines: ctx.cuisines,
      servings: ctx.servings,
      mealType: dto.mealType,
    };
    const signature = recipeSignature(input);

    let rows: RecipeCache[] = [];
    if (!dto.refresh) {
      rows = await this.prisma.recipeCache.findMany({
        where: { recipeSignature: signature, expiresAt: { gt: new Date() } },
        orderBy: { generatedAt: 'desc' },
        take: RECIPE_COUNT,
      });
    }
    const fromCache = rows.length > 0;
    if (!fromCache) rows = await this.generateAndStore(signature, input, ctx);

    await this.logRequest(userId, signature, input, fromCache, rows.length);

    const recipes = rows
      .map((row) => this.toResponse(row, ctx))
      .filter((r) => r.conflicts.length === 0)
      .sort(
        (a, b) =>
          b.usesSoon.length - a.usesSoon.length ||
          a.missingCount - b.missingCount,
      );

    return { recipes, fromCache };
  }

  async getById(userId: string, recipeId: string): Promise<RecipeResponse> {
    const row = await this.prisma.recipeCache.findUnique({
      where: { id: recipeId },
    });
    if (!row)
      throw new NotFoundException('That recipe is no longer available.');
    return this.toResponse(row, await this.loadContext(userId));
  }

  async favorites(userId: string): Promise<RecipeResponse[]> {
    const [ctx, favorites] = await Promise.all([
      this.loadContext(userId),
      this.prisma.recipeFavorite.findMany({
        where: { userId },
        include: { recipe: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return favorites.map((f) => this.toResponse(f.recipe, ctx));
  }

  /** Idempotent: favoriting twice is fine. */
  async setFavorite(
    userId: string,
    recipeId: string,
    favorite: boolean,
  ): Promise<{ isFavorite: boolean }> {
    if (favorite) {
      const exists = await this.prisma.recipeCache.count({
        where: { id: recipeId },
      });
      if (!exists)
        throw new NotFoundException('That recipe is no longer available.');
      await this.prisma.recipeFavorite.upsert({
        where: { userId_recipeId: { userId, recipeId } },
        update: {},
        create: { userId, recipeId },
      });
    } else {
      await this.prisma.recipeFavorite.deleteMany({
        where: { userId, recipeId },
      });
    }
    return { isFavorite: favorite };
  }

  private async generateAndStore(
    signature: string,
    input: PromptInput,
    ctx: UserContext,
  ): Promise<RecipeCache[]> {
    let drafts: DraftRecipe[];
    try {
      const reply = await this.llm.complete({
        system: SYSTEM_PROMPT,
        prompt: buildRecipePrompt(input),
        json: true,
        maxTokens: 6_000,
        temperature: 0.7,
        timeoutMs: 60_000,
      });
      const parsed = parseJsonObject(reply) as { recipes?: unknown[] };
      drafts = (parsed.recipes ?? [])
        .map(toDraft)
        .filter((d): d is DraftRecipe => d !== null);
    } catch (error) {
      if (
        error instanceof Error &&
        error.name === 'ServiceUnavailableException'
      )
        throw error;
      this.logger.error(
        `Recipe generation failed: ${(error as Error).message}`,
      );
      throw new BadGatewayException(
        "We couldn't come up with recipes right now. Please try again.",
      );
    }

    // Safety net: never trust the prompt alone with allergies and diets.
    const safe = drafts.filter((d) => {
      const conflicts = findConflicts(
        d.ingredients.map((i) => i.name),
        ctx.allergies,
        ctx.diet,
      );
      if (conflicts.length)
        this.logger.warn(`Dropped "${d.name}": ${conflicts.join('; ')}`);
      return conflicts.length === 0;
    });
    if (safe.length === 0) {
      throw new BadGatewayException(
        "We couldn't find recipes that fit your diet and allergies. Please try again.",
      );
    }

    const imageUrls = await Promise.all(
      safe.map((d) => this.images.find(d.name)),
    );
    const expiresAt = new Date(Date.now() + CACHE_DAYS * 86_400_000);

    return this.prisma.$transaction(
      safe.map((d, i) => {
        const names = d.ingredients.map((x) => x.name);
        return this.prisma.recipeCache.create({
          data: {
            recipeSignature: signature,
            recipeName: d.name,
            description: d.description,
            prepTime: d.prepTime,
            cookTime: d.cookTime,
            servings: d.servings,
            difficulty: d.difficulty,
            cuisine: d.cuisine,
            mealType: d.mealType,
            ingredientsUsed: d.ingredients,
            missingIngredients: [],
            tags: [],
            instructions: d.steps.join('\n'),
            recipePayload: {
              imageUrl: imageUrls[i],
              tips: d.tips,
            } as Prisma.InputJsonValue,
            llmModel: 'llm',
            promptVersion: PROMPT_VERSION,
            vegetarian: findConflicts(names, [], 'vegetarian').length === 0,
            vegan: findConflicts(names, [], 'vegan').length === 0,
            glutenFree: findConflicts(names, ['gluten']).length === 0,
            expiresAt,
          },
        });
      }),
    );
  }

  /** Builds the app-facing recipe, checking each ingredient against the *current* pantry. */
  private toResponse(row: RecipeCache, ctx: UserContext): RecipeResponse {
    const payload = (row.recipePayload ?? {}) as {
      imageUrl?: string | null;
      tips?: unknown;
    };
    const rawIngredients = Array.isArray(row.ingredientsUsed)
      ? (row.ingredientsUsed as unknown[])
      : [];
    const usesSoon = new Set<string>();

    const ingredients = rawIngredients.map((raw) => {
      const item =
        typeof raw === 'string'
          ? { name: raw, amount: '' }
          : {
              name: asText((raw as { name?: unknown }).name),
              amount: asText((raw as { amount?: unknown }).amount),
            };
      const match = findPantryMatch(item.name, ctx.pantry);
      const useSoon = !!match && isUseSoon(match.expiryDate);
      if (useSoon && match) usesSoon.add(match.ingredientName);
      return { ...item, have: !!match || isStaple(item.name), useSoon };
    });

    return {
      id: row.id,
      name: row.recipeName,
      description: row.description ?? '',
      imageUrl: payload.imageUrl ?? null,
      prepTime: row.prepTime,
      cookTime: row.cookTime ?? 0,
      servings: row.servings ?? 2,
      difficulty: row.difficulty,
      mealType: row.mealType ?? 'dinner',
      cuisine: row.cuisine,
      ingredients,
      steps: row.instructions
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      tips: asStrings(payload.tips),
      missingCount: ingredients.filter((i) => !i.have).length,
      usesSoon: [...usesSoon],
      isFavorite: ctx.favoriteIds.has(row.id),
      conflicts: findConflicts(
        ingredients.map((i) => i.name),
        ctx.allergies,
        ctx.diet,
      ),
    };
  }

  private async loadContext(userId: string): Promise<UserContext> {
    const [user, pantry, favorites] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId } }),
      this.prisma.pantryItem.findMany({ where: { userId } }),
      this.prisma.recipeFavorite.findMany({
        where: { userId },
        select: { recipeId: true },
      }),
    ]);
    if (!user) throw new NotFoundException('Account not found.');
    return {
      diet: user.diet,
      allergies: asStrings(user.allergies),
      cuisines: asStrings(user.cuisinePreference),
      servings: user.householdSize,
      pantry,
      favoriteIds: new Set(favorites.map((f) => f.recipeId)),
    };
  }

  private async logRequest(
    userId: string,
    signature: string,
    input: PromptInput,
    fromCache: boolean,
    count: number,
  ): Promise<void> {
    try {
      await this.prisma.recipeRequest.create({
        data: {
          userId,
          dishType: input.mealType ?? null,
          ingredients: input.pantry,
          constraints: [input.diet ?? 'none', ...input.allergies],
          recipeSignature: signature,
          cachedRecipesUsed: fromCache,
          llmCalled: !fromCache,
          responseCount: count,
        },
      });
    } catch (error) {
      this.logger.warn(`Request log failed: ${(error as Error).message}`);
    }
  }
}
