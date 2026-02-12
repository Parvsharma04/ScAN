# ScAN - User Stories

**Version:** 1.0  
**Last Updated:** February 2026  
**Format:** As a [user type], I want [goal] so that [benefit]

---

## 📋 Table of Contents

1. [Epic 1: Onboarding & User Profile](#epic-1-onboarding--user-profile)
2. [Epic 2: Scanning & Inventory](#epic-2-scanning--inventory)
3. [Epic 3: Recipe Discovery](#epic-3-recipe-discovery)
4. [Epic 4: Recipe Interaction](#epic-4-recipe-interaction)
5. [Epic 5: Shopping & Commerce](#epic-5-shopping--commerce)
6. [Epic 6: Meal Planning](#epic-6-meal-planning)
7. [Epic 7: Notifications & Alerts](#epic-7-notifications--alerts)
8. [Epic 8: Social & Sharing](#epic-8-social--sharing)
9. [Epic 9: Premium Features](#epic-9-premium-features)
10. [Epic 10: Analytics & Insights](#epic-10-analytics--insights)

---

## 🎯 Story Point Reference

| Points | Effort | Example |
|--------|--------|---------|
| 1 | Few hours | UI text change |
| 2 | Half day | Simple component |
| 3 | 1 day | Feature with API |
| 5 | 2-3 days | Complex feature |
| 8 | 1 week | Major feature |
| 13 | 2 weeks | Epic-level feature |

---

## Epic 1: Onboarding & User Profile

### US-1.1: User Registration
**As a** new user  
**I want to** create an account using my email or social login  
**So that** I can save my data and access it across devices

**Acceptance Criteria:**
- [ ] User can register with email/password
- [ ] User can register with Google OAuth
- [ ] User can register with Apple ID
- [ ] Email verification is sent
- [ ] Password must be minimum 8 characters with 1 number
- [ ] Error messages are clear and helpful

**Story Points:** 5  
**Priority:** P0 (Must Have)

---

### US-1.2: Dietary Preference Selection
**As a** new user  
**I want to** specify my dietary preferences during onboarding  
**So that** I only see relevant recipes

**Acceptance Criteria:**
- [ ] Options include: Vegetarian, Non-Vegetarian, Vegan, Pescatarian, Flexitarian
- [ ] User can select one primary preference
- [ ] Selection is visually clear (icons + text)
- [ ] Can be skipped with "No preference" option
- [ ] Can be changed later in settings

**Story Points:** 3  
**Priority:** P0 (Must Have)

---

### US-1.3: Allergy & Intolerance Selection
**As a** user with food allergies  
**I want to** specify my allergies during onboarding  
**So that** recipes containing those ingredients are flagged or hidden

**Acceptance Criteria:**
- [ ] Common allergies listed: Nuts, Gluten, Dairy, Eggs, Shellfish, Soy, Sesame
- [ ] User can select multiple allergies
- [ ] "Other" option with text input for custom allergies
- [ ] Allergies are prominently warned in recipe views
- [ ] Can be updated in profile settings

**Story Points:** 3  
**Priority:** P0 (Must Have)

---

### US-1.4: Cuisine Preference Selection
**As a** user  
**I want to** select my preferred cuisines  
**So that** recipe suggestions match my taste

**Acceptance Criteria:**
- [ ] Options include: Indian, Chinese, Italian, Mexican, Thai, Mediterranean, American, Japanese, Korean, Middle Eastern
- [ ] User can select multiple cuisines
- [ ] Regional Indian options: North Indian, South Indian, Bengali, Gujarati, Punjabi
- [ ] Preferences affect recipe ranking (not filtering)

**Story Points:** 2  
**Priority:** P1 (Should Have)

---

### US-1.5: Cooking Skill Level
**As a** beginner cook  
**I want to** indicate my cooking skill level  
**So that** I receive appropriately complex recipes

**Acceptance Criteria:**
- [ ] Three options: Beginner, Intermediate, Advanced
- [ ] Visual descriptions for each level
- [ ] Affects recipe difficulty filter defaults
- [ ] Beginner users see simplified instructions

**Story Points:** 2  
**Priority:** P1 (Should Have)

---

### US-1.6: Household Size
**As a** user cooking for a family  
**I want to** specify my household size  
**So that** recipes are scaled appropriately

**Acceptance Criteria:**
- [ ] Input: 1, 2, 3, 4, 5+ people
- [ ] Default serving size in recipes matches household size
- [ ] Affects shopping list quantities

**Story Points:** 2  
**Priority:** P1 (Should Have)

---

### US-1.7: Health Goals
**As a** health-conscious user  
**I want to** set my health goals  
**So that** recipes support my dietary objectives

**Acceptance Criteria:**
- [ ] Options: Weight Loss, Muscle Gain, Heart Health, Diabetic-Friendly, General Wellness, None
- [ ] Multiple goals can be selected
- [ ] Nutrition information is highlighted based on goals
- [ ] Recipe suggestions prioritize goal-aligned options

**Story Points:** 3  
**Priority:** P2 (Nice to Have)

---

### US-1.8: Maximum Cooking Time
**As a** busy professional  
**I want to** set my maximum preferred cooking time  
**So that** I only see quick recipes that fit my schedule

**Acceptance Criteria:**
- [ ] Options: Under 15 min, Under 30 min, Under 45 min, Under 1 hour, No limit
- [ ] Filters recipe suggestions by default
- [ ] Can be overridden for specific searches

**Story Points:** 2  
**Priority:** P1 (Should Have)

---

### US-1.9: Edit Profile
**As a** returning user  
**I want to** update my profile and preferences  
**So that** my experience stays relevant as my needs change

**Acceptance Criteria:**
- [ ] All onboarding preferences are editable
- [ ] Changes take effect immediately
- [ ] Profile photo upload option
- [ ] Name and email are editable

**Story Points:** 3  
**Priority:** P1 (Should Have)

---

## Epic 2: Scanning & Inventory

### US-2.1: Barcode Scanning
**As a** user  
**I want to** scan product barcodes with my camera  
**So that** I can quickly add items to my pantry

**Acceptance Criteria:**
- [ ] Camera opens with barcode scanning overlay
- [ ] Barcode is recognized within 2 seconds
- [ ] Product details are fetched and displayed
- [ ] User can confirm or edit details before adding
- [ ] Haptic feedback on successful scan
- [ ] Works offline with cached products

**Story Points:** 5 (Already implemented)  
**Priority:** P0 (Must Have)

---

### US-2.2: Image Recognition Scanning
**As a** user with unpackaged produce  
**I want to** take a photo of fruits/vegetables  
**So that** I can add them to my pantry without a barcode

**Acceptance Criteria:**
- [ ] Camera shows "Take Photo" mode
- [ ] AI identifies the item with confidence score
- [ ] Multiple item suggestions if uncertain
- [ ] User confirms correct item
- [ ] Works for common produce (tomatoes, onions, potatoes, etc.)
- [ ] Graceful fallback to manual entry if unrecognized

**Story Points:** 8  
**Priority:** P1 (Should Have)

---

### US-2.3: Multi-Item Batch Scanning
**As a** user returning from grocery shopping  
**I want to** scan multiple items in one session  
**So that** I can quickly add my entire grocery haul

**Acceptance Criteria:**
- [ ] "Batch Mode" toggle in scan screen
- [ ] Scanned items appear in a list
- [ ] Running count of items scanned
- [ ] Edit quantity for each item
- [ ] "Add All to Pantry" button
- [ ] Individual item removal before adding

**Story Points:** 5  
**Priority:** P1 (Should Have)

---

### US-2.4: Receipt OCR Scanning
**As a** user  
**I want to** scan my grocery receipt  
**So that** items are automatically extracted and added

**Acceptance Criteria:**
- [ ] Camera captures receipt image
- [ ] OCR extracts item names and quantities
- [ ] User reviews extracted items
- [ ] Edit/remove items before adding
- [ ] Supports common Indian supermarket formats

**Story Points:** 8  
**Priority:** P2 (Nice to Have)

---

### US-2.5: Voice-to-Add Items
**As a** user with hands full  
**I want to** add items using voice commands  
**So that** I can update my pantry hands-free

**Acceptance Criteria:**
- [ ] Voice button in pantry screen
- [ ] "Add 2 kg tomatoes" is understood
- [ ] Supports quantity + unit + item format
- [ ] Works in English and Hindi
- [ ] Confirmation before adding
- [ ] Error handling for unclear speech

**Story Points:** 5  
**Priority:** P2 (Nice to Have)

---

### US-2.6: Manual Item Entry
**As a** user  
**I want to** manually add items to my pantry  
**So that** I can track items that weren't scanned

**Acceptance Criteria:**
- [ ] Search/autocomplete for ingredient names
- [ ] Quantity input with unit selector
- [ ] Optional expiry date picker
- [ ] Optional category selection
- [ ] Quick-add for common items

**Story Points:** 3 (Already implemented)  
**Priority:** P0 (Must Have)

---

### US-2.7: View Pantry Inventory
**As a** user  
**I want to** see all items in my pantry  
**So that** I know what I have available

**Acceptance Criteria:**
- [ ] List view with item name, quantity, expiry
- [ ] Category grouping (Dairy, Vegetables, Grains, etc.)
- [ ] Search/filter functionality
- [ ] Sort by: Name, Expiry Date, Recently Added
- [ ] Visual indicator for low stock
- [ ] Visual indicator for expiring soon (red/orange)

**Story Points:** 5 (Already implemented)  
**Priority:** P0 (Must Have)

---

### US-2.8: Edit Pantry Item
**As a** user  
**I want to** edit item details in my pantry  
**So that** I can correct mistakes or update quantities

**Acceptance Criteria:**
- [ ] Tap item to open edit modal
- [ ] Edit quantity, unit, expiry date
- [ ] Delete item option
- [ ] "Used Up" quick action
- [ ] History of changes logged

**Story Points:** 3  
**Priority:** P0 (Must Have)

---

### US-2.9: Set Expiry Dates
**As a** user  
**I want to** set expiry dates for perishable items  
**So that** I'm reminded before they spoil

**Acceptance Criteria:**
- [ ] Date picker for expiry
- [ ] "Best Before" vs "Use By" distinction
- [ ] Auto-suggest expiry based on product type
- [ ] Expiry shown in pantry list view
- [ ] Color coding: Green (>7 days), Orange (3-7 days), Red (<3 days)

**Story Points:** 3  
**Priority:** P1 (Should Have)

---

### US-2.10: Consume/Use Item
**As a** user  
**I want to** mark items as used/consumed  
**So that** my pantry reflects actual inventory

**Acceptance Criteria:**
- [ ] "Use" button with quantity input
- [ ] Partial consumption supported
- [ ] Item removed when quantity reaches 0
- [ ] Log entry created for analytics
- [ ] Undo option for accidental consumption

**Story Points:** 3  
**Priority:** P1 (Should Have)

---

## Epic 3: Recipe Discovery

### US-3.1: Generate Recipes from Pantry
**As a** user  
**I want to** get recipe suggestions based on my pantry  
**So that** I can cook with what I already have

**Acceptance Criteria:**
- [ ] "What can I cook?" button generates recipes
- [ ] Recipes prioritize pantry items
- [ ] Shows which pantry items are used
- [ ] Shows missing ingredients (if any)
- [ ] Respects dietary preferences
- [ ] Response time < 5 seconds

**Story Points:** 8 (Already implemented)  
**Priority:** P0 (Must Have)

---

### US-3.2: Filter Recipes by Category
**As a** user  
**I want to** filter recipes by meal type  
**So that** I find appropriate dishes for the occasion

**Acceptance Criteria:**
- [ ] Categories: Breakfast, Lunch, Dinner, Snacks, Desserts, Beverages
- [ ] Filter chips at top of recipe screen
- [ ] Multiple categories can be selected
- [ ] Results update in real-time

**Story Points:** 3  
**Priority:** P1 (Should Have)

---

### US-3.3: Filter Recipes by Cuisine
**As a** user  
**I want to** filter recipes by cuisine type  
**So that** I can find dishes from specific regions

**Acceptance Criteria:**
- [ ] Cuisine filter dropdown
- [ ] Options match onboarding selections + more
- [ ] Can combine with other filters
- [ ] "All Cuisines" default option

**Story Points:** 2  
**Priority:** P1 (Should Have)

---

### US-3.4: Filter by Cooking Time
**As a** busy user  
**I want to** filter recipes by preparation time  
**So that** I only see recipes I have time to make

**Acceptance Criteria:**
- [ ] Quick filter: Under 15, 30, 45, 60 min
- [ ] Shows total time (prep + cook)
- [ ] Results sorted by time ascending

**Story Points:** 2  
**Priority:** P1 (Should Have)

---

### US-3.5: Filter by Difficulty
**As a** beginner cook  
**I want to** filter recipes by difficulty  
**So that** I don't attempt dishes beyond my skill

**Acceptance Criteria:**
- [ ] Options: Easy, Medium, Hard
- [ ] Default based on user skill level
- [ ] Icons indicating difficulty

**Story Points:** 2  
**Priority:** P2 (Nice to Have)

---

### US-3.6: Search Recipes
**As a** user  
**I want to** search for specific recipes by name  
**So that** I can find a particular dish I'm craving

**Acceptance Criteria:**
- [ ] Search bar at top of recipes screen
- [ ] Search by recipe name
- [ ] Search by ingredient
- [ ] Recent searches saved
- [ ] Autocomplete suggestions

**Story Points:** 3  
**Priority:** P1 (Should Have)

---

### US-3.7: Swipe-Based Recipe Discovery
**As a** user exploring new dishes  
**I want to** swipe through recipe cards like a dating app  
**So that** I can quickly browse and save interesting recipes

**Acceptance Criteria:**
- [ ] Card stack UI with recipe image + name
- [ ] Swipe right = Like/Save
- [ ] Swipe left = Skip/Not interested
- [ ] Swipe up = View full recipe
- [ ] Like animation feedback
- [ ] Learn from swipes to improve suggestions
- [ ] Undo last swipe option

**Story Points:** 8  
**Priority:** P1 (Should Have)

---

### US-3.8: Expiring Soon Recipe Suggestions
**As a** user  
**I want to** see recipes that use my expiring ingredients  
**So that** I reduce food waste

**Acceptance Criteria:**
- [ ] "Use It Up" section on home screen
- [ ] Highlights expiring ingredients in recipe
- [ ] Sorted by urgency (most expiring first)
- [ ] Badge showing "Uses 3 expiring items"

**Story Points:** 5  
**Priority:** P1 (Should Have)

---

### US-3.9: View Recipe Details
**As a** user  
**I want to** see complete recipe information  
**So that** I can decide if I want to cook it

**Acceptance Criteria:**
- [ ] Recipe name and image
- [ ] Prep time, cook time, total time
- [ ] Servings with scaling option
- [ ] Difficulty level
- [ ] Ingredient list with quantities
- [ ] Pantry match indicator (checkmarks)
- [ ] Missing ingredients highlighted
- [ ] Step-by-step instructions
- [ ] Nutrition information
- [ ] Tags (Vegetarian, Quick, etc.)

**Story Points:** 5  
**Priority:** P0 (Must Have)

---

### US-3.10: Scale Recipe Servings
**As a** user cooking for different group sizes  
**I want to** adjust the number of servings  
**So that** ingredient quantities scale correctly

**Acceptance Criteria:**
- [ ] +/- buttons to adjust servings
- [ ] Ingredients recalculate automatically
- [ ] Smart rounding (no 0.33 eggs)
- [ ] Default to household size

**Story Points:** 3  
**Priority:** P2 (Nice to Have)

---

## Epic 4: Recipe Interaction

### US-4.1: Favorite a Recipe
**As a** user  
**I want to** save recipes I like to favorites  
**So that** I can easily find them later

**Acceptance Criteria:**
- [ ] Heart icon on recipe cards and detail page
- [ ] Tap to toggle favorite status
- [ ] Visual feedback (filled heart)
- [ ] Saved to "Favorites" section
- [ ] Works offline (syncs later)

**Story Points:** 3  
**Priority:** P0 (Must Have)

---

### US-4.2: View Favorite Recipes
**As a** user  
**I want to** access my saved favorite recipes  
**So that** I can cook them again

**Acceptance Criteria:**
- [ ] "Favorites" tab/section in app
- [ ] Grid/list view of saved recipes
- [ ] Sort by: Recently Added, Name, Cuisine
- [ ] Remove from favorites option
- [ ] Empty state with call-to-action

**Story Points:** 3  
**Priority:** P0 (Must Have)

---

### US-4.3: Rate a Recipe
**As a** user who cooked a recipe  
**I want to** rate it with stars  
**So that** my feedback improves recommendations

**Acceptance Criteria:**
- [ ] 5-star rating system
- [ ] Rate after "I cooked this"
- [ ] Rating affects future recommendations
- [ ] Can update rating later

**Story Points:** 3  
**Priority:** P2 (Nice to Have)

---

### US-4.4: Mark Recipe as Cooked
**As a** user  
**I want to** mark a recipe as cooked  
**So that** ingredients are deducted from pantry

**Acceptance Criteria:**
- [ ] "I Cooked This" button
- [ ] Confirm ingredients used
- [ ] Auto-deduct quantities from pantry
- [ ] Prompt to rate recipe
- [ ] Add to cooking history

**Story Points:** 5  
**Priority:** P1 (Should Have)

---

### US-4.5: Step-by-Step Cooking Mode
**As a** user cooking  
**I want to** follow recipe steps one at a time  
**So that** I don't lose my place

**Acceptance Criteria:**
- [ ] Full-screen step view
- [ ] Large, readable text
- [ ] Next/Previous step buttons
- [ ] Swipe between steps
- [ ] Keep screen awake
- [ ] Step progress indicator
- [ ] Timer integration per step

**Story Points:** 5  
**Priority:** P1 (Should Have)

---

### US-4.6: Set Cooking Timers
**As a** user following a recipe  
**I want to** set timers for cooking steps  
**So that** I don't overcook anything

**Acceptance Criteria:**
- [ ] Timer button on relevant steps
- [ ] Pre-filled with suggested time
- [ ] Background timer notification
- [ ] Multiple simultaneous timers
- [ ] Alarm sound when complete

**Story Points:** 5  
**Priority:** P2 (Nice to Have)

---

### US-4.7: Add Notes to Recipe
**As a** user  
**I want to** add personal notes to recipes  
**So that** I remember modifications I made

**Acceptance Criteria:**
- [ ] "Add Note" option on recipe detail
- [ ] Text input for personal notes
- [ ] Notes visible on subsequent views
- [ ] Private to user

**Story Points:** 2  
**Priority:** P3 (Future)

---

## Epic 5: Shopping & Commerce

### US-5.1: Auto-Generate Shopping List
**As a** user planning to cook  
**I want to** generate a shopping list from missing ingredients  
**So that** I know exactly what to buy

**Acceptance Criteria:**
- [ ] "Add Missing to Shopping List" button
- [ ] Only adds items not in pantry
- [ ] Shows required quantity
- [ ] Can add from multiple recipes
- [ ] Consolidates duplicate items

**Story Points:** 5  
**Priority:** P0 (Must Have)

---

### US-5.2: View Shopping List
**As a** user  
**I want to** view my shopping list  
**So that** I can see what I need to buy

**Acceptance Criteria:**
- [ ] List view with item name and quantity
- [ ] Checkbox to mark as purchased
- [ ] Group by category (Produce, Dairy, etc.)
- [ ] Edit item details
- [ ] Delete items
- [ ] Clear completed items

**Story Points:** 3  
**Priority:** P0 (Must Have)

---

### US-5.3: Manual Add to Shopping List
**As a** user  
**I want to** manually add items to my shopping list  
**So that** I can track non-recipe items

**Acceptance Criteria:**
- [ ] "Add Item" button
- [ ] Search/autocomplete for items
- [ ] Quantity and unit input
- [ ] Quick-add for common items

**Story Points:** 2  
**Priority:** P1 (Should Have)

---

### US-5.4: Order from Quick Commerce
**As a** user with missing ingredients  
**I want to** order from Blinkit/Zepto with one tap  
**So that** I can get ingredients delivered quickly

**Acceptance Criteria:**
- [ ] "Order Now" button on shopping list
- [ ] Platform selector (Blinkit, Zepto, BigBasket)
- [ ] Deep link opens platform app
- [ ] Search query pre-filled
- [ ] Works if platform app is installed
- [ ] Fallback to browser if not installed

**Story Points:** 5  
**Priority:** P0 (Must Have)

---

### US-5.5: See Ingredient on Multiple Platforms
**As a** price-conscious user  
**I want to** see the same ingredient across platforms  
**So that** I can compare and choose

**Acceptance Criteria:**
- [ ] "Buy" button shows platform options
- [ ] Platform logos with approximate delivery time
- [ ] Opens selected platform
- [ ] Remember preferred platform

**Story Points:** 3  
**Priority:** P1 (Should Have)

---

### US-5.6: Quick-Buy Missing Recipe Ingredients
**As a** user viewing a recipe  
**I want to** buy all missing ingredients with one action  
**So that** I can cook this recipe soon

**Acceptance Criteria:**
- [ ] "Buy Missing Ingredients" button on recipe
- [ ] Shows list of missing items
- [ ] Platform selector
- [ ] Deep link with all items
- [ ] Track conversion for analytics

**Story Points:** 5  
**Priority:** P0 (Must Have)

---

### US-5.7: Low Stock Alerts
**As a** user  
**I want to** be notified when staples are running low  
**So that** I can restock before running out

**Acceptance Criteria:**
- [ ] Set "low stock" threshold per item
- [ ] Push notification when below threshold
- [ ] Quick action to add to shopping list
- [ ] Configurable for common staples

**Story Points:** 3  
**Priority:** P2 (Nice to Have)

---

### US-5.8: Share Shopping List
**As a** user  
**I want to** share my shopping list with family  
**So that** anyone can pick up the groceries

**Acceptance Criteria:**
- [ ] Share button on shopping list
- [ ] Generate shareable link
- [ ] Copy to clipboard
- [ ] Share via WhatsApp, SMS
- [ ] View-only shared lists

**Story Points:** 3  
**Priority:** P2 (Nice to Have)

---

## Epic 6: Meal Planning

### US-6.1: Generate Weekly Meal Plan
**As a** busy user  
**I want to** generate a weekly meal plan  
**So that** I don't have to think about meals daily

**Acceptance Criteria:**
- [ ] "Plan My Week" button
- [ ] AI generates 7-day plan
- [ ] Breakfast, Lunch, Dinner for each day
- [ ] Respects dietary preferences
- [ ] Uses pantry items efficiently
- [ ] Balanced nutrition across days
- [ ] Regenerate option if not satisfied

**Story Points:** 13  
**Priority:** P1 (Should Have) - Premium

---

### US-6.2: View Meal Plan Calendar
**As a** user  
**I want to** see my meal plan in calendar view  
**So that** I can see what's planned for each day

**Acceptance Criteria:**
- [ ] Weekly calendar view
- [ ] Meal slots for each day
- [ ] Tap meal to see recipe details
- [ ] Drag to rearrange meals
- [ ] Empty slots for flexibility

**Story Points:** 5  
**Priority:** P1 (Should Have)

---

### US-6.3: Swap Meal in Plan
**As a** user  
**I want to** swap a planned meal for something else  
**So that** I can adjust based on mood or availability

**Acceptance Criteria:**
- [ ] "Swap" button on each meal
- [ ] Suggest alternatives with same ingredients
- [ ] Search for specific recipe
- [ ] Update shopping list accordingly

**Story Points:** 3  
**Priority:** P2 (Nice to Have)

---

### US-6.4: Generate Shopping List from Meal Plan
**As a** user with a meal plan  
**I want to** generate a shopping list for the week  
**So that** I can buy everything in one trip

**Acceptance Criteria:**
- [ ] "Generate Shopping List" button
- [ ] Consolidates ingredients from all meals
- [ ] Subtracts pantry items
- [ ] Groups by store section
- [ ] Shows which meal needs each item

**Story Points:** 5  
**Priority:** P1 (Should Have)

---

### US-6.5: Save Meal Plan as Template
**As a** user  
**I want to** save a meal plan as a template  
**So that** I can reuse it in future weeks

**Acceptance Criteria:**
- [ ] "Save as Template" option
- [ ] Name the template
- [ ] View saved templates
- [ ] Apply template to any week
- [ ] Edit template meals

**Story Points:** 3  
**Priority:** P3 (Future)

---

## Epic 7: Notifications & Alerts

### US-7.1: Expiry Reminder Notification
**As a** user  
**I want to** receive notifications before items expire  
**So that** I can use them in time

**Acceptance Criteria:**
- [ ] Push notification 3 days before expiry
- [ ] Notification shows item name and days left
- [ ] Tap opens "Use It Up" recipes
- [ ] Configurable reminder timing (1, 2, 3, 7 days)

**Story Points:** 3  
**Priority:** P1 (Should Have)

---

### US-7.2: Low Stock Notification
**As a** user  
**I want to** be notified when essentials are low  
**So that** I remember to restock

**Acceptance Criteria:**
- [ ] Configure "essential" items (milk, eggs, bread)
- [ ] Set low threshold per item
- [ ] Push notification when below threshold
- [ ] Quick action: Add to shopping list

**Story Points:** 3  
**Priority:** P2 (Nice to Have)

---

### US-7.3: Meal Reminder Notification
**As a** user with a meal plan  
**I want to** be reminded about upcoming meals  
**So that** I can start cooking on time

**Acceptance Criteria:**
- [ ] Notification at configured time (e.g., 6 PM for dinner)
- [ ] Shows planned recipe name
- [ ] Tap opens recipe in cooking mode
- [ ] Configurable per meal type

**Story Points:** 3  
**Priority:** P2 (Nice to Have)

---

### US-7.4: Daily Recipe Suggestion
**As a** user  
**I want to** receive a daily recipe suggestion  
**So that** I get cooking inspiration

**Acceptance Criteria:**
- [ ] Daily push notification at configurable time
- [ ] Recipe based on current pantry
- [ ] Considers user preferences
- [ ] "Not Today" dismisses, "Cook" opens recipe
- [ ] Can be disabled in settings

**Story Points:** 3  
**Priority:** P2 (Nice to Have)

---

### US-7.5: Configure Notification Preferences
**As a** user  
**I want to** control which notifications I receive  
**So that** I'm not overwhelmed by alerts

**Acceptance Criteria:**
- [ ] Settings screen for notifications
- [ ] Toggle each notification type
- [ ] Set quiet hours
- [ ] Frequency controls (daily, weekly)

**Story Points:** 3  
**Priority:** P1 (Should Have)

---

## Epic 8: Social & Sharing

### US-8.1: Share Recipe via Link
**As a** user  
**I want to** share a recipe with friends  
**So that** they can try it too

**Acceptance Criteria:**
- [ ] Share button on recipe detail
- [ ] Generates unique shareable link
- [ ] Link opens recipe in app (or web fallback)
- [ ] Share to WhatsApp, Instagram, Messages
- [ ] Copy link option

**Story Points:** 5  
**Priority:** P0 (Must Have)

---

### US-8.2: Share Recipe as Image
**As a** user  
**I want to** share a recipe as a beautiful image  
**So that** it looks good on social media

**Acceptance Criteria:**
- [ ] "Share as Image" option
- [ ] Generates branded recipe card image
- [ ] Includes recipe name, image, key details
- [ ] ScAN watermark/branding
- [ ] Direct share to Instagram Stories

**Story Points:** 5  
**Priority:** P2 (Nice to Have)

---

### US-8.3: Receive Shared Recipe
**As a** user  
**I want to** open recipes shared by friends  
**So that** I can cook what they recommend

**Acceptance Criteria:**
- [ ] Deep link opens app to recipe
- [ ] Recipe loads with full details
- [ ] Option to save to favorites
- [ ] Works for non-users (shows app install prompt)

**Story Points:** 3  
**Priority:** P1 (Should Have)

---

### US-8.4: Shared Family Pantry
**As a** household member  
**I want to** share my pantry with family  
**So that** we all see the same inventory

**Acceptance Criteria:**
- [ ] Create "Household" group
- [ ] Invite members via link
- [ ] Shared pantry view
- [ ] See who added what
- [ ] Sync changes in real-time

**Story Points:** 8  
**Priority:** P3 (Future)

---

## Epic 9: Premium Features

### US-9.1: View Premium Features
**As a** free user  
**I want to** see what premium features are available  
**So that** I can decide if the upgrade is worth it

**Acceptance Criteria:**
- [ ] Premium features marked with badge/lock
- [ ] "Go Premium" screen listing all benefits
- [ ] Comparison: Free vs Premium
- [ ] Clear pricing information

**Story Points:** 2  
**Priority:** P1 (Should Have)

---

### US-9.2: Subscribe to Premium
**As a** user  
**I want to** subscribe to ScAN Pro  
**So that** I can access premium features

**Acceptance Criteria:**
- [ ] Monthly and yearly plan options
- [ ] Secure payment via Razorpay/Apple/Google
- [ ] Subscription activates immediately
- [ ] Receipt sent via email
- [ ] Free trial option (7 days)

**Story Points:** 8  
**Priority:** P0 (Must Have)

---

### US-9.3: Ad-Free Experience
**As a** premium user  
**I want to** use the app without ads  
**So that** my experience is uninterrupted

**Acceptance Criteria:**
- [ ] No banner ads shown
- [ ] No interstitial ads
- [ ] No sponsored content in feed
- [ ] Immediate effect after subscription

**Story Points:** 2  
**Priority:** P0 (Must Have)

---

### US-9.4: Cancel Subscription
**As a** premium user  
**I want to** cancel my subscription  
**So that** I'm not charged after current period

**Acceptance Criteria:**
- [ ] Cancel option in settings
- [ ] Clear confirmation dialog
- [ ] Access continues until period ends
- [ ] Downgrade to free at period end
- [ ] Win-back offer before confirming

**Story Points:** 3  
**Priority:** P0 (Must Have)

---

### US-9.5: Restore Purchases
**As a** user who reinstalled the app  
**I want to** restore my premium subscription  
**So that** I don't lose my paid features

**Acceptance Criteria:**
- [ ] "Restore Purchases" button in settings
- [ ] Verifies with app stores
- [ ] Unlocks features if valid subscription
- [ ] Error message if no subscription found

**Story Points:** 2  
**Priority:** P0 (Must Have)

---

## Epic 10: Analytics & Insights

### US-10.1: View Pantry Analytics
**As a** user  
**I want to** see insights about my pantry usage  
**So that** I can optimize my grocery shopping

**Acceptance Criteria:**
- [ ] Most used ingredients chart
- [ ] Items wasted (expired) this month
- [ ] Money saved by reducing waste
- [ ] Shopping frequency trends
- [ ] Category breakdown

**Story Points:** 5  
**Priority:** P2 (Nice to Have) - Premium

---

### US-10.2: View Cooking History
**As a** user  
**I want to** see my cooking history  
**So that** I can track what I've made

**Acceptance Criteria:**
- [ ] List of recipes cooked with dates
- [ ] Filter by month
- [ ] Cuisine variety chart
- [ ] Repeat favorites
- [ ] Total recipes cooked

**Story Points:** 3  
**Priority:** P2 (Nice to Have)

---

### US-10.3: View Nutrition Summary
**As a** health-conscious user  
**I want to** see my nutrition intake summary  
**So that** I can track my diet

**Acceptance Criteria:**
- [ ] Weekly/monthly calorie average
- [ ] Macro breakdown (protein, carbs, fat)
- [ ] Comparison to goals
- [ ] Trend charts over time
- [ ] Export option

**Story Points:** 5  
**Priority:** P2 (Nice to Have) - Premium

---

### US-10.4: Food Waste Reduction Score
**As an** eco-conscious user  
**I want to** see my food waste score  
**So that** I can reduce my environmental impact

**Acceptance Criteria:**
- [ ] Waste reduction percentage
- [ ] Items saved from expiring
- [ ] Gamification: badges, streaks
- [ ] Tips to improve score
- [ ] Monthly comparison

**Story Points:** 3  
**Priority:** P3 (Future)

---

## 📊 Story Summary by Epic

| Epic | Total Stories | P0 | P1 | P2 | P3 | Story Points |
|------|---------------|----|----|----|----|--------------|
| 1. Onboarding | 9 | 3 | 4 | 2 | 0 | 23 |
| 2. Scanning | 10 | 4 | 4 | 2 | 0 | 43 |
| 3. Recipe Discovery | 10 | 2 | 6 | 2 | 0 | 43 |
| 4. Recipe Interaction | 7 | 2 | 2 | 2 | 1 | 26 |
| 5. Shopping & Commerce | 8 | 3 | 2 | 3 | 0 | 29 |
| 6. Meal Planning | 5 | 0 | 3 | 1 | 1 | 29 |
| 7. Notifications | 5 | 0 | 2 | 3 | 0 | 15 |
| 8. Social & Sharing | 4 | 1 | 1 | 1 | 1 | 21 |
| 9. Premium | 5 | 4 | 1 | 0 | 0 | 17 |
| 10. Analytics | 4 | 0 | 0 | 3 | 1 | 16 |
| **TOTAL** | **67** | **19** | **25** | **19** | **4** | **262** |

---

## 🚀 MVP Scope (P0 Stories)

**Must-have for launch (19 stories, ~90 story points):**

1. User registration & authentication
2. Dietary preferences & allergies
3. Barcode scanning
4. Manual item entry
5. View pantry inventory
6. Edit pantry items
7. Generate recipes from pantry
8. View recipe details
9. Favorite recipes
10. View favorites
11. Auto-generate shopping list
12. View shopping list
13. Order from quick commerce
14. Quick-buy missing ingredients
15. Share recipe via link
16. Subscribe to premium
17. Ad-free experience
18. Cancel subscription
19. Restore purchases

---

## 📅 Sprint Planning Suggestion

### Sprint 1-2: Core Onboarding + Scanning
- US-1.1, US-1.2, US-1.3 (Registration, Diet, Allergies)
- US-2.1, US-2.6, US-2.7, US-2.8 (Scanning, Manual Entry, View/Edit Pantry)

### Sprint 3-4: Recipe Features
- US-3.1, US-3.9 (Generate & View Recipes)
- US-4.1, US-4.2 (Favorites)

### Sprint 5-6: Shopping & Commerce
- US-5.1, US-5.2, US-5.4, US-5.6 (Shopping List, Quick Commerce)
- US-8.1, US-8.3 (Share Recipe)

### Sprint 7-8: Premium & Polish
- US-9.1, US-9.2, US-9.3, US-9.4, US-9.5 (Subscriptions)
- Bug fixes, performance optimization

### Sprint 9-12: Enhanced Features
- US-2.2, US-2.3 (Image Recognition, Batch Scan)
- US-3.7 (Swipe Discovery)
- US-6.1, US-6.2 (Meal Planning)

---

*Document Version: 1.0*  
*Last Updated: February 2026*  
*Total User Stories: 67*
