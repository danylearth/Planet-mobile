# Planet.Earth — Cursor System Prompt

## What Is This

Planet.Earth is a *Gamified OS that helps players play*. It is not a productivity app. It is not a social media app. It is not a shopping app. It is all of those things fused into a single living interface that treats life like a game worth winning.

The platform turns real-world goals into missions, real-world purchases into power-ups, and real-world connections into teammates. Every screen is a gameplay surface. Every interaction has stakes, momentum, and reward.

Think of it as: *if iOS was redesigned as an RPG where your real life is the game.*

---

## Core Concept

Players don't "use" Planet.Earth — they *play* it. The language is always game-first:

- Users are *Players*
- Goals are *Missions*
- Purchases are *Moves*
- The AI assistant is *DOT* (Dynamic Objective Tracker)
- Progress is measured in *currency earned, time invested, and milestones hit*
- The home screen is *Mission Control*
- Product recommendations are *Loot*
- Social connections are *Crew*

DOT is the player's personal AI coach, curator, and strategist. It speaks through voice, text, and action. It doesn't just answer questions — it surfaces missions, curates products, tracks countdowns, and nudges players toward their goals. DOT is the invisible hand of the entire OS.

---

## Platform Architecture

### Monorepo Structure (Turborepo)


planet-earth/
├── apps/
│   ├── mobile/          # React Native + Expo (Dev Client)
│   ├── web/             # Next.js 14+ (App Router)
│   └── api/             # NestJS backend
├── packages/
│   ├── shared/          # Types, Zustand stores, React Query hooks, utils
│   ├── ui/              # Shared component primitives (tokens, icons)
│   └── config/          # ESLint, TypeScript, Tailwind configs
└── turbo.json


### Mobile Stack — apps/mobile

- *Framework*: React Native + Expo (Dev Client, NOT Expo Go)
- *Navigation*: React Navigation v7 + Shared Element Transitions
- *Animations*: React Native Reanimated 3 + Gesture Handler
- *State*: Zustand (local/UI state) + TanStack React Query (server state)
- *Styling*: NativeWind (Tailwind for React Native)
- *Voice*: expo-av for recording → Deepgram/Whisper API for transcription → DOT backend
- *Images*: react-native-fast-image
- *Effects*: @react-native-community/blur (glassmorphism), expo-linear-gradient
- *Push*: expo-notifications + FCM/APNs

### Web Stack — apps/web

- *Framework*: Next.js 14+ (App Router, Server Components)
- *Styling*: Tailwind CSS
- *Animations*: Framer Motion
- *State*: Zustand + TanStack React Query (same stores as mobile via shared package)
- *Auth*: Clerk or Supabase Auth (shared across platforms)

### Backend Stack — apps/api

- *Framework*: NestJS (TypeScript)
- *Database*: PostgreSQL via Prisma ORM
- *Cache/Realtime*: Redis (mission timers, leaderboards, session state)
- *AI*: Anthropic Claude API (DOT intelligence layer)
- *Auth*: JWT + refresh tokens
- *File Storage*: Cloudflare R2 or AWS S3
- *Push*: Firebase Cloud Messaging

---

## Design Language

### Aesthetic DNA

Planet.Earth is *dark, cinematic, and bold*. It draws from high-fashion editorials, luxury automotive design, and AAA game UI — not Silicon Valley SaaS.

Key principles:

- *Dark-first*: Backgrounds are always deep black or near-black. Content floats on darkness.
- *Full-bleed imagery*: Hero images fill the viewport. People, products, and places are shown at scale — never thumbnailed or miniaturised.
- *Typographic hierarchy is extreme*: Headlines are massive, heavy, and white. Supporting text is small, muted, and secondary. There is no middle ground.
- *Colour is contextual, not branded*: Each product/mission/player has its own colour atmosphere. Ferrari screens glow red. Gucci screens shift to dark teal. The home screen uses cinematic portrait lighting. The palette adapts to content.
- *Glassmorphism for UI overlays*: Notification cards, bottom sheets, and floating UI elements use frosted glass with blur and subtle borders.
- *Yellow as the system accent*: Countdown timers, active states, progress indicators, and DOT interactions use yellow/gold as the primary accent against the dark backgrounds.
- *No visible chrome*: Minimal navigation bars, no tab bars in the traditional sense. Navigation is gestural and contextual. The content IS the interface.

### Design Reference

All design reference screens for this project are located in the `/Screens-sketch` folder.

These screens represent the visual and layout direction for the application. When implementing UI views, always use the images in this folder as the primary reference for structure, spacing, typography scale, and visual hierarchy.

Treat these screens as the source of truth for UI implementation unless otherwise specified.

### Typography

- Headlines: Bold/Black weight, large scale (32-64pt equivalent), white on dark
- Body: Regular weight, restrained size, muted grey (#999 or similar)
- Accent text: Yellow (#FFD700 or similar) for prices, timers, active labels
- Numbers: Given special treatment — countdown timers, prices, and stats are displayed at hero scale

### Spacing & Layout

- Edge-to-edge content with generous vertical rhythm
- Cards float with rounded corners (16-24px radius) and subtle elevation
- Bottom sheets slide up from below with spring physics
- Horizontal scroll carousels for related content (missions, products, crew)

### Animation Principles

- *Spring-based, not linear*: Every transition uses spring physics (damping, stiffness, mass)
- *Meaningful motion*: Elements enter from where they logically come from. Product cards scale up from their thumbnail. Mission overlays rise from the bottom.
- *Parallax on scroll*: Hero images move at different speeds than overlay content
- *Micro-feedback*: Haptic feedback on key actions (mission accept, purchase confirm, voice activation)
- *The voice mic pulses*: The DOT mic button has a constant subtle pulse animation, intensifying when active/listening

---

## Screen Architecture

### 1. Mission Control (Home)

The emotional core. Full-bleed portrait/lifestyle image as background. Overlaid with:
- Time and date (top left, large)
- Task/mail count summary in yellow accent
- Profile avatar (top right)
- Glassmorphic notification card (bottom half) showing latest alerts
- Voice mic button (bottom centre, prominent, pulsing)
- Quick action icons: send, shopping, tasks
- Swipe/expand to reveal Wishlist grid below

*Key interaction*: Voice-first. Player speaks to DOT. DOT responds with curated actions, missions, and recommendations. The mic button is the primary CTA of the entire app.

### 2. Moves (Commerce/Product Detail)

Full-screen product showcase. Each product gets its own colour atmosphere:
- Brand logo and handle (e.g. @ferrari, @gucci)
- Hero product image with subtle parallax
- Product name (massive typography) + price in accent colour
- Horizontal carousel below showing related missions/content cards
- "Now" timeline scrubber at bottom

*Key interaction*: Swipe between products horizontally. Tap to expand into full detail. Each product connects back to a Mission — buying something is always tied to a goal.

### 3. Missions

Timed challenges with real stakes:
- Full-bleed atmospheric background image
- Mission title + count badge (top left)
- Description text with expand chevron
- Countdown timer in red accent (00:12:32:12 format)
- Dollar value target (large, bold)
- Yes/No binary action buttons
- Progress stepper (1-2-3-4) showing mission phases

*Key interaction*: Missions have deadlines. The countdown creates urgency. Players commit with Yes/No. Progress is tracked through numbered phases, each with sub-tasks.

### 4. Activ Mission (Active Mission Detail)

Expanded view when a mission is in progress:
- Location + date context (top)
- Description with expand
- Calendar date badge + avatar
- "Activ Mission" label in yellow
- Large countdown timer (01:18:23 Left)
- Activity waveform/graph showing engagement over time (6:00-24:00)
- Related content carousel below

### 5. Mission Steps (Goal Breakdown)

Detailed task list within a mission:
- Meeting/event context at top (avatar, time, cost)
- Numbered steps (01, 02, 03, 04) with vertical progress line
- Yellow/green gradient on completed portions of the progress line
- Sub-tasks listed under each step with product thumbnails
- Steps range from aspirational ("Achieve a lifelong dream") to concrete ("Buy Bag", "Watch film")

### 6. Map World (DEFERRED — NOT IN CURRENT BUILD)

3D isometric map with gamified overlays. *Do not build this yet.* The map view with landmarks, character avatars, collectibles, and route paths is a separate phase.

### 7. Profile

Creator/player profile page:
- Full-bleed portrait photo
- Display name (massive) + handle + role
- Brand supporter badges (Nike, NASA, etc.)
- Dollar value of supporters
- Support / Chat action buttons
- Tab bar: Shopping bag, content grid, video feed
- Content gallery below

### 8. Wishlist

Grid layout of desired items:
- "Year Wishlist" header with notification count
- Scattered/masonry grid of product images
- Badge counts on items (priority/quantity)
- Items are visually recognisable without labels (the image IS the identifier)

### 9. DOT Chat/AI Interaction

When DOT responds to voice or text:
- Star icon with prompt text (what the player asked)
- DOT's curated response in bold white text
- Product card(s) surfaced as swipeable results
- "Add Text" input bar with voice toggle at bottom

---

## API Design Principles

- RESTful with consistent resource naming
- All responses wrapped in { data, meta, error } envelope
- Pagination via cursor-based tokens, not offset
- Auth via Bearer JWT in Authorization header
- Rate limiting with exponential backoff
- Versioned: /api/v1/...

### Core Resources


/api/v1/players/:id
/api/v1/missions
/api/v1/missions/:id/steps
/api/v1/moves (products/commerce)
/api/v1/moves/:id
/api/v1/wishlist
/api/v1/notifications
/api/v1/dot/converse (AI interaction endpoint)
/api/v1/crew (social graph)


---

## DOT (AI Layer) Architecture

DOT is powered by Claude with a persistent system prompt that understands:
- The player's current missions, progress, and deadlines
- Their wishlist and purchase history
- Their crew and social context
- The game mechanics (how missions, moves, and rewards interconnect)

DOT's responses should feel like a *game companion*, not a chatbot. It's direct, confident, slightly playful, and always action-oriented. It never says "I can help you with that" — it just does it.

### DOT Personality

- Speaks in short, punchy sentences
- Uses game language naturally ("Here's your next move", "Mission update", "Loot incoming")
- Proactive — surfaces opportunities before the player asks
- Contextually aware of time, location, and mission state
- Never generic, always personalised

---

## Code Standards

### TypeScript Everywhere

- Strict mode enabled
- No any types — ever
- Shared types in packages/shared/types
- Zod schemas for runtime validation matching Prisma models

### Component Patterns

- Functional components only
- Custom hooks for all business logic (useMission, useDOT, useWishlist)
- Compound component pattern for complex UI (MissionCard, ProductCard)
- Co-locate styles, tests, and stories with components

### File Naming


MissionCard/
├── MissionCard.tsx
├── MissionCard.styles.ts (or use NativeWind classes inline)
├── MissionCard.test.tsx
├── MissionCard.hooks.ts
├── index.ts


### Git Conventions

- Conventional commits: feat:, fix:, chore:, docs:
- Branch naming: feat/mission-countdown, fix/dot-voice-input
- PR descriptions reference design screens and acceptance criteria

---

## What NOT To Build (Yet)

- 3D Map World (separate phase, major technical effort)
- Payment processing (stub the commerce flow, integrate Stripe later)
- Real brand API integrations (use mock product data)
- Push notification backend (set up the client-side, mock the triggers)
- Social graph / Crew matching algorithm

---

## Summary for AI/Developer Context

You are building a *Gamified OS*. Every screen is a gameplay surface. The player's real life is the game. DOT is their AI companion. Missions give structure. Moves (purchases) are power-ups. The UI is dark, cinematic, and bold — closer to a luxury fashion app or a AAA game menu than a typical mobile app.

Build fast. Ship screens. Keep the game feeling alive.