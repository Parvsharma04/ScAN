<div align="center">

# ScAN

**Scan your food. See what to use first. Cook it. Buy what's missing.**

[![CI](https://github.com/Parvsharma04/ScAN/actions/workflows/ci.yml/badge.svg)](https://github.com/Parvsharma04/ScAN/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Parvsharma04/ScAN?label=download)](https://github.com/Parvsharma04/ScAN/releases/latest)

<img src="docs/screenshots/pantry.png" width="200" alt="Pantry" />
<img src="docs/screenshots/cook.png" width="200" alt="Recipe ideas" />
<img src="docs/screenshots/recipe.png" width="200" alt="Recipe" />
<img src="docs/screenshots/shop.png" width="200" alt="Shopping list" />

</div>

## Download

Get the latest **APK** from [Releases](https://github.com/Parvsharma04/ScAN/releases/latest), open it on your Android phone and allow the install. iOS isn't built yet (see [iOS](#ios)).

## What it does

| | |
| --- | --- |
| **Pantry** | Scan a barcode or type an item. Food that expires soon is shown at the top. "Used up" comes with Undo. |
| **Cook** | Recipe ideas from what you have, ranked by how much expiring food they use, then by fewest missing items. Recipes that clash with your diet or allergies are filtered out. |
| **Cooking mode** | Big step-by-step text, and the screen stays on. |
| **Shop** | Add a recipe's missing ingredients in one tap, tick them off in the shop, then move them into your pantry. Each item has a search link for Blinkit and Zepto. |
| **No sign-up wall** | Try it as a guest, then create an account later without losing anything. |
| **Privacy** | Camera used only for barcodes. No ads or tracking. You can delete your account and data in the app. |

<div align="center">
<img src="docs/screenshots/onboarding.png" width="200" alt="Onboarding" />
<img src="docs/screenshots/add-item.png" width="200" alt="Add item" />
<img src="docs/screenshots/cooking.png" width="200" alt="Cooking mode" />
<img src="docs/screenshots/pantry-dark.png" width="200" alt="Dark mode" />
</div>

## How it's built

```
backend/    NestJS + Prisma + PostgreSQL API  →  backend/README.md
frontend/   Expo (React Native) app for Android, iOS and web
.github/    CI and release workflows
```

- **Barcodes**: looked up on [Open Food Facts](https://world.openfoodfacts.org).
- **Recipes**: written by an LLM (Groq, falling back to Gemini), cached per pantry for 7 days, and checked against your allergies and diet in backend code.
- **Photos**: from [Pexels](https://www.pexels.com/api/).

## Run locally

You need Node 22+, pnpm (`corepack enable`) and Docker (or your own PostgreSQL).

```bash
# Database
docker run -d --name scan-db -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=scan postgres:16

# API → http://localhost:3000
cd backend
cp .env.example .env          # set JWT_SECRET and GROQ_API_KEY (free at console.groq.com)
pnpm install && pnpm db:migrate && pnpm start:dev

# App
cd ../frontend
pnpm install && pnpm start    # scan the QR code with Expo Go, or press w for web
```

The app finds the API on port 3000 of the computer running Expo, so keep your phone on the same Wi-Fi. To use a different server, set `EXPO_PUBLIC_API_BASE_URL` in `frontend/.env`.

**Checks** (the same as CI):

```bash
cd backend  && pnpm typecheck && pnpm lint && pnpm test && pnpm build
cd frontend && pnpm typecheck && pnpm test
```

## Releasing

```bash
git tag v1.0.0 && git push origin v1.0.0
```

You can also run **Release** from the Actions tab and enter a version. The workflow will:

1. Build a signed **APK** (to install directly) and an **AAB** (for Google Play).
2. Push the backend image to `ghcr.io/<owner>/scan-backend:<version>` and `:latest`.
3. Publish a GitHub Release with the files, checksums and install steps.

Tags with a dash (`v1.1.0-beta.1`) become pre-releases. **CI** runs on every push and pull request. It covers:
- backend typecheck, lint, tests and build
- migrations on a fresh Postgres, plus a schema drift check
- app typecheck, tests, and the Android/web bundle

### One-time setup

**Settings → Secrets and variables → Actions:**

| Kind | Name | Needed | Value |
| --- | --- | --- | --- |
| Variable | `API_BASE_URL` | Yes | Your deployed API, e.g. `https://api.example.com`. Must be **https** (Android blocks http in release builds). |
| Variable | `PRIVACY_POLICY_URL` | No | Hosted privacy policy. Without it the built-in one is shown. |
| Secret | `ANDROID_KEYSTORE_BASE64` | Recommended | Upload keystore, base64-encoded |
| Secret | `ANDROID_KEYSTORE_PASSWORD` | With keystore | |
| Secret | `ANDROID_KEY_ALIAS` | With keystore | |
| Secret | `ANDROID_KEY_PASSWORD` | With keystore | |

```bash
keytool -genkeypair -v -keystore scan-release.keystore -alias scan -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 scan-release.keystore   # → ANDROID_KEYSTORE_BASE64
```

Keep the keystore safe: Play only accepts updates signed with the same key. Without one, releases are signed with a debug key, which is fine for testers but can't go on Play.

### Deploy the backend

The image applies migrations on start and listens on port 3000:

```bash
docker run -p 3000:3000 \
  -e DATABASE_URL=postgresql://... -e JWT_SECRET=... -e GROQ_API_KEY=... \
  ghcr.io/<owner>/scan-backend:latest
```

It runs anywhere that runs containers (Render, Fly.io, Railway, a VPS). Put it behind HTTPS and use that URL as `API_BASE_URL`. GHCR packages start private: make the package public, or log in to GHCR on your host.

### iOS

The app supports iOS, but publishing needs a paid Apple Developer account, so the workflow skips it. Once you have one, use [EAS Build](https://docs.expo.dev/build/introduction/): `npx eas-cli build --platform ios`.
