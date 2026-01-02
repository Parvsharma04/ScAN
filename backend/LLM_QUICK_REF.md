# LLM Adapter Pattern - Quick Reference

## 🎯 What Is It?

A flexible system to use different AI providers (Groq, Gemini, etc.) for recipe generation without changing your code.

## ⚡ Quick Start

### 1. Get Free Groq API Key
Visit: https://console.groq.com/ → Create account → Get API key

### 2. Add to .env
```env
GROQ_API_KEY=your-key-here
LLM_PROVIDER=groq
```

### 3. Done! ✅
Your recipe generation now uses Groq (fastest AI available)

## 🔄 Switch Providers

### Use Groq (Fastest)
```env
LLM_PROVIDER=groq
GROQ_API_KEY=your-groq-key
```

### Use Gemini (Highest Quality)
```env
LLM_PROVIDER=gemini
GEMINI_API_KEY=your-gemini-key
```

## 📊 Which Provider Should I Use?

| Provider | When to Use | Get Key |
|----------|-------------|---------|
| **Groq** 🚀 | Production (fast responses needed) | [console.groq.com](https://console.groq.com/) |
| **Gemini** 🎨 | When quality matters more than speed | [ai.google.dev](https://ai.google.dev/) |

## 🧪 Test It

```bash
# Start server
pnpm run start:dev

# Should see in console:
✅ Using Groq as LLM provider

# Test recipe generation
curl -X POST http://localhost:3000/recipes/generate \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ethnicity": "indian", "dishType": "curry"}'
```

## 📚 Full Documentation

- **Implementation Guide:** [LLM_ADAPTER_GUIDE.md](./LLM_ADAPTER_GUIDE.md)
- **Summary:** [LLM_IMPLEMENTATION_SUMMARY.md](./LLM_IMPLEMENTATION_SUMMARY.md)

## 🆘 Troubleshooting

**Problem:** "No LLM provider configured"  
**Solution:** Add GROQ_API_KEY or GEMINI_API_KEY to .env

**Problem:** Recipes not generating  
**Solution:** Check console logs, verify API key is valid

**Problem:** Slow responses  
**Solution:** Use Groq instead of Gemini

## 🔧 Environment Variables

```env
# Required (one of these)
GROQ_API_KEY=gsk_...        # Get from console.groq.com
GEMINI_API_KEY=...          # Get from ai.google.dev

# Optional (defaults to groq)
LLM_PROVIDER=groq           # Options: groq, gemini
```

## ✅ Features

- ⚡ **Auto-fallback:** If primary provider fails, tries next
- 🔄 **Hot-swapping:** Change providers without restarting
- 📊 **Monitoring:** See which provider is active
- 🛡️ **Error handling:** Clear error messages if not configured

---

**Need Help?** Check the full guides or open an issue!
