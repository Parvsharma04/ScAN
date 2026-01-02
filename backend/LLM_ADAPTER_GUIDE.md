# LLM Adapter Pattern - Implementation Guide

## 🎯 Overview

The ScAN backend now uses the **Adapter Pattern** for LLM (Large Language Model) integration. This allows seamless switching between different LLM providers (Groq, Gemini, OpenAI, etc.) without changing business logic.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     RecipeService                           │
│  (Business Logic - doesn't know which LLM is used)          │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                  LLMAdapterService                          │
│  (Selects and delegates to appropriate provider)            │
└────────────────────────┬────────────────────────────────────┘
                         │
         ┌───────────────┼───────────────┐
         │               │               │
         ▼               ▼               ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ GroqLLM      │  │ GeminiLLM    │  │ Future:      │
│ Provider     │  │ Provider     │  │ OpenAI, etc  │
└──────────────┘  └──────────────┘  └──────────────┘
```

## 📁 File Structure

```
backend/src/recipe/
├── llm/
│   ├── llm-provider.interface.ts     # Interface for all providers
│   ├── llm-adapter.service.ts        # Adapter service (main)
│   ├── groq-llm.provider.ts          # Groq implementation
│   └── gemini-llm.provider.ts        # Gemini implementation
├── recipe.service.ts                 # Uses LLMAdapterService
├── recipe.module.ts                  # Registers all providers
└── recipe-llm.service.ts             # Deprecated (kept for compatibility)
```

## 🔧 Configuration

### Environment Variables

Add these to your `.env` file:

```env
# LLM Provider Configuration
LLM_PROVIDER=groq              # Options: groq, gemini (default: groq)

# Groq API (Recommended - Fast & Free tier available)
GROQ_API_KEY=your-groq-api-key-here

# Gemini API (Alternative)
GEMINI_API_KEY=your-gemini-api-key-here
```

### Priority System

The adapter automatically selects providers in this order:

1. **Configured `LLM_PROVIDER`** (from env variable)
2. **First available configured provider** (fallback)
3. **Error** if none configured

Example:
```env
LLM_PROVIDER=groq           # Will use Groq if GROQ_API_KEY is set
# If GROQ_API_KEY is missing, falls back to Gemini
# If neither is set, throws error
```

## 🚀 Getting API Keys

### Groq (Recommended)
1. Visit: https://console.groq.com/
2. Sign up for free account
3. Go to API Keys section
4. Create new API key
5. Copy to `.env` as `GROQ_API_KEY`

**Advantages:**
- ✅ Very fast inference (fastest available)
- ✅ Free tier available
- ✅ Uses Mixtral 8x7B (excellent for recipes)
- ✅ OpenAI-compatible API

### Gemini
1. Visit: https://ai.google.dev/
2. Get API key from Google AI Studio
3. Copy to `.env` as `GEMINI_API_KEY`

**Advantages:**
- ✅ High quality responses
- ✅ Free tier available
- ✅ Uses Gemini 1.5 Pro

## 💻 Usage

### In Your Code

The adapter is transparent to your business logic:

```typescript
// recipe.service.ts
export class RecipeService {
  constructor(
    private llmAdapter: LLMAdapterService,
  ) {}

  async generateRecipes(...) {
    // Automatically uses configured provider
    const response = await this.llmAdapter.generateRecipes(
      availableIngredients,
      dishType,
      ethnicity,
      dietaryRestrictions,
    );
    // ... process response
  }
}
```

### Checking Active Provider

```typescript
// Get active provider name
const providerName = this.llmAdapter.getActiveProviderName();
console.log(`Using: ${providerName}`); // "Groq" or "Gemini"

// Check if configured
if (this.llmAdapter.isConfigured()) {
  // Safe to call generateRecipes
}

// Get all configured providers
const providers = this.llmAdapter.getConfiguredProviders();
console.log(providers); // ["groq", "gemini"]
```

### Manual Provider Switching (Testing)

```typescript
// Switch to specific provider at runtime
this.llmAdapter.switchProvider('gemini');
```

## 🔌 Adding New Providers

### Step 1: Create Provider Class

Create `openai-llm.provider.ts`:

```typescript
import { Injectable } from '@nestjs/common';
import { LLMProvider, LLMRecipeResponse } from './llm-provider.interface';
import { AppConfigService } from '../../config/config.service';

@Injectable()
export class OpenAILLMProvider implements LLMProvider {
  constructor(private configService: AppConfigService) {}

  getProviderName(): string {
    return 'OpenAI';
  }

  isConfigured(): boolean {
    return !!this.configService.openaiApiKey;
  }

  async generateRecipes(...): Promise<LLMRecipeResponse> {
    // Your OpenAI implementation
  }
}
```

### Step 2: Update Config Service

Add to `config.service.ts`:

```typescript
get openaiApiKey(): string | undefined {
  return this.nestConfigService.get<string>('OPENAI_API_KEY');
}
```

### Step 3: Register in Module

Update `recipe.module.ts`:

```typescript
providers: [
  GroqLLMProvider,
  GeminiLLMProvider,
  OpenAILLMProvider,  // Add here
  LLMAdapterService,
],
```

### Step 4: Register in Adapter

Update `llm-adapter.service.ts` constructor:

```typescript
constructor(
  private groqProvider: GroqLLMProvider,
  private geminiProvider: GeminiLLMProvider,
  private openaiProvider: OpenAILLMProvider,  // Add here
) {
  this.providers.set('groq', this.groqProvider);
  this.providers.set('gemini', this.geminiProvider);
  this.providers.set('openai', this.openaiProvider);  // Add here
}
```

## 📊 Provider Comparison

| Provider | Speed | Cost | Quality | Free Tier | Best For |
|----------|-------|------|---------|-----------|----------|
| **Groq** | ⚡⚡⚡⚡⚡ | 💰 | ⭐⭐⭐⭐ | ✅ Yes | Production (fast responses) |
| **Gemini** | ⚡⚡⚡⚡ | 💰💰 | ⭐⭐⭐⭐⭐ | ✅ Yes | High quality recipes |
| **OpenAI** | ⚡⚡⚡ | 💰💰💰 | ⭐⭐⭐⭐⭐ | ❌ No | Premium features |

## 🧪 Testing

### Test Different Providers

```bash
# Test with Groq
LLM_PROVIDER=groq pnpm run start:dev

# Test with Gemini
LLM_PROVIDER=gemini pnpm run start:dev
```

### Verify Provider Selection

Check console output on startup:
```
✅ Using Groq as LLM provider
```

or

```
⚠️ Preferred provider 'groq' not configured. Using Gemini as fallback.
```

### Test API Call

```bash
curl -X POST http://localhost:3000/recipes/generate \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "ethnicity": "indian",
    "dishType": "curry"
  }'
```

## 🐛 Troubleshooting

### Error: "No LLM provider configured"

**Solution:** Set at least one API key in `.env`:
```env
GROQ_API_KEY=your-key-here
# or
GEMINI_API_KEY=your-key-here
```

### Error: "Provider not found"

**Solution:** Check `LLM_PROVIDER` value matches registered provider:
```env
LLM_PROVIDER=groq  # Must be "groq" or "gemini"
```

### Poor Recipe Quality

**Solutions:**
1. Try different provider: `LLM_PROVIDER=gemini`
2. Adjust temperature in provider implementation
3. Improve prompt engineering

### Slow Response Times

**Solutions:**
1. Use Groq (fastest): `LLM_PROVIDER=groq`
2. Enable caching (already implemented)
3. Reduce `maxTokens` in provider config

## 📈 Performance Monitoring

### Log Output

The adapter logs key events:

```typescript
🤖 Generating recipes using Groq...
✅ Successfully generated 5 recipes
```

or

```typescript
❌ Error generating recipes with Groq: API timeout
```

### Add Custom Monitoring

```typescript
// In your code
const startTime = Date.now();
const recipes = await this.llmAdapter.generateRecipes(...);
const duration = Date.now() - startTime;
console.log(`Recipe generation took ${duration}ms`);
```

## 🔒 Security Best Practices

1. **Never commit API keys** to git
2. **Use environment variables** for all credentials
3. **Rotate keys** regularly
4. **Monitor usage** to detect abuse
5. **Set rate limits** on your API endpoints

## 🎯 Benefits of Adapter Pattern

✅ **Flexibility** - Easy to switch providers  
✅ **Extensibility** - Add new providers without changing business logic  
✅ **Testability** - Mock providers for testing  
✅ **Maintainability** - Changes isolated to provider implementations  
✅ **Fallback Support** - Automatic failover to backup provider  

## 📚 Additional Resources

- **Groq Docs**: https://console.groq.com/docs
- **Gemini Docs**: https://ai.google.dev/docs
- **Adapter Pattern**: https://refactoring.guru/design-patterns/adapter

## 🎉 Quick Start

1. **Get Groq API key** (recommended): https://console.groq.com/
2. **Add to .env**:
   ```env
   GROQ_API_KEY=gsk_...
   LLM_PROVIDER=groq
   ```
3. **Start server**:
   ```bash
   pnpm run start:dev
   ```
4. **Verify** in console:
   ```
   ✅ Using Groq as LLM provider
   ```
5. **Done!** Your app now uses Groq for recipe generation.

---

For questions or issues, check the troubleshooting section or review provider implementations in `/src/recipe/llm/`.
