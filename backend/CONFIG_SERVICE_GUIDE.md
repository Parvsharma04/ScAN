# Config Service Usage Guide

## Overview

The `AppConfigService` provides centralized, type-safe access to all environment variables. This replaces direct `process.env` usage throughout the application.

## Quick Example

### Before (Direct process.env)
```typescript
// ❌ Not ideal - magic strings, no type safety
const apiKey = process.env.GEMINI_API_KEY;
const port = process.env.PORT ?? 3000;
```

### After (Using AppConfigService)
```typescript
// ✅ Type-safe, centralized, validated
constructor(private configService: AppConfigService) {
  const apiKey = this.configService.geminiApiKey;
  const port = this.configService.port;
}
```

## Available Config Properties

### Server Configuration
```typescript
configService.port          // number (default: 3000)
configService.nodeEnv       // string (default: 'development')
configService.isDevelopment // boolean
configService.isProduction  // boolean
```

### Database
```typescript
configService.databaseUrl   // string (default: 'file:./dev.db')
```

### JWT Authentication
```typescript
configService.jwtSecret     // string (required - throws if not set)
configService.jwtExpiresIn  // string (default: '24h')
```

### External APIs
```typescript
configService.googleVisionApiKey    // string | undefined
configService.geminiApiKey          // string | undefined
configService.openFoodFactsApiUrl   // string (default: production URL)
```

### Feature Flags
```typescript
configService.enableRecipeGeneration  // boolean (default: true)
```

### Logging
```typescript
configService.logLevel  // string (default: 'info')
```

## Where Config Service is Used

### 1. Main Application (src/main.ts)
```typescript
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const configService = app.get(AppConfigService);
  configService.validateConfig();  // Validates at startup

  const port = configService.port;
  await app.listen(port);
  console.log(`Running on port ${port}`);
}
```

### 2. Recipe LLM Service (src/recipe/recipe-llm.service.ts)
```typescript
@Injectable()
export class RecipeLLMService {
  private readonly apiKey: string | undefined;

  constructor(private configService: AppConfigService) {
    this.apiKey = this.configService.geminiApiKey;
  }

  async generateRecipes(...) {
    if (!this.apiKey) {
      throw new Error('GEMINI_API_KEY not configured');
    }
    // Use apiKey
  }
}
```

### 3. Image Service (src/scan/image.service.ts)
```typescript
@Injectable()
export class ImageService {
  constructor(
    private normalizer: IngredientNormalizerService,
    private configService: AppConfigService,
  ) {
    // Already prepared for config usage
  }
}
```

## How to Add New Configs

### Step 1: Add Getter to ConfigService
```typescript
// src/config/config.service.ts
export class AppConfigService {
  // ... existing getters ...

  // Add new getter
  get myNewConfig(): string {
    return this.nestConfigService.get<string>('MY_NEW_CONFIG', 'default-value');
  }
}
```

### Step 2: Use in Your Service
```typescript
constructor(private configService: AppConfigService) {
  const value = this.configService.myNewConfig;
}
```

### Step 3: Add to .env
```env
MY_NEW_CONFIG=my-value
```

## Configuration Validation

The config service validates critical configurations at startup:

```typescript
// In src/config/config.service.ts
validateConfig(): void {
  const requiredConfigs = ['JWT_SECRET'];

  if (this.enableRecipeGeneration && !this.geminiApiKey) {
    console.warn('⚠️ GEMINI_API_KEY not set. Recipe generation will fail.');
  }

  if (!this.googleVisionApiKey) {
    console.warn('⚠️ GOOGLE_VISION_API_KEY not set. Image scanning will fail.');
  }

  for (const config of requiredConfigs) {
    if (!this.nestConfigService.get<string>(config)) {
      throw new Error(`Critical config missing: ${config}`);
    }
  }
}

// Called in main.ts before app starts
configService.validateConfig();
```

## Environment Variables Reference

### Required
```env
JWT_SECRET=your-secret-key-here
```

### Recommended
```env
GEMINI_API_KEY=your-gemini-api-key
GOOGLE_VISION_API_KEY=your-google-cloud-api-key
```

### Optional
```env
PORT=3000
NODE_ENV=development
DATABASE_URL=file:./dev.db
LOG_LEVEL=info
ENABLE_RECIPE_GENERATION=true
OPEN_FOOD_FACTS_API_URL=https://world.openfoodfacts.org/api/v0
JWT_EXPIRES_IN=24h
```

## Benefits

✅ **Type Safety** - All configs are typed (string, number, boolean)
✅ **Centralization** - Single source of truth for all environment variables
✅ **Validation** - Critical configs checked at startup
✅ **Defaults** - Sensible defaults for optional configs
✅ **Maintainability** - Easy to add new configs
✅ **Testing** - Can easily mock for testing
✅ **Documentation** - Self-documenting property names

## Testing with Config Service

### Mock ConfigService in Tests
```typescript
describe('MyService', () => {
  let service: MyService;
  let configService: AppConfigService;

  beforeEach(async () => {
    const mockConfigService = {
      geminiApiKey: 'test-key',
      port: 3000,
      isDevelopment: true,
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MyService,
        {
          provide: AppConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<MyService>(MyService);
    configService = module.get<AppConfigService>(AppConfigService);
  });

  it('should use config service', () => {
    expect(service.getSomeConfig()).toBe('test-key');
  });
});
```

## Migration from process.env

### Search and Replace Pattern
```typescript
// Before
const value = process.env.MY_VAR ?? 'default';

// After
const value = this.configService.myVar; // Define getter in ConfigService
```

### Checklist
- [ ] Create getter in AppConfigService
- [ ] Add JSDoc comment
- [ ] Update service to inject ConfigService
- [ ] Update service to use configService.myVar
- [ ] Test the service
- [ ] Remove direct process.env usage
- [ ] Document in this file

## Production Deployment Checklist

- [ ] Set JWT_SECRET to strong random value
- [ ] Set GEMINI_API_KEY for recipe generation
- [ ] Set GOOGLE_VISION_API_KEY for image scanning
- [ ] Set NODE_ENV=production
- [ ] Update DATABASE_URL to PostgreSQL
- [ ] Set LOG_LEVEL=warn for production
- [ ] Run configService.validateConfig() (done in main.ts)
- [ ] Test all APIs with production config

## Troubleshooting

### "JWT_SECRET is not configured"
- Add `JWT_SECRET=your-secret` to .env file
- Restart the application

### "GEMINI_API_KEY not configured"
- Recipe generation will skip LLM calls
- Set `GEMINI_API_KEY=your-key` to enable
- Restart the application

### Config not updating
- NestJS ConfigModule caches values at startup
- You must restart the application for changes to take effect
- Restart: `pnpm run start:dev`

## References

- NestJS ConfigModule: https://docs.nestjs.com/techniques/configuration
- Environment Variables Best Practices: https://12factor.net/config
