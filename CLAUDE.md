# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A single-developer personal portfolio site built as a scroll-driven ("scrollytelling") experience. The centerpiece is an interactive 3D keyboard (a Spline scene) that reacts to page scroll and keypresses: skills are keycaps, and scrolling drives the keyboard through hero → skills → projects → contact "sections" via GSAP ScrollTrigger. Stack: **Next.js 14 (App Router) + React 18 + TypeScript + Tailwind CSS v3**, with GSAP + Framer Motion + Lenis for motion, Spline/three for 3D, Resend for the contact form, and socket.io for realtime multiplayer cursors. Adapted from the open-source `Naresh-Khatri/Portfolio`; most personal data is still placeholder ("Huzaif", dummy project entries).

## Repository layout quirk (read first)

The Git repo and the actual Next.js app live in the **`PORTFOLIO/` subdirectory**, not at the outer `Portfolio_try/` folder. The outer folder only holds a stub `package-lock.json` (empty `packages`). **Run all commands from `PORTFOLIO/`** — that is where `package.json`, `.git`, and `src/` are. Both `yarn.lock` and a real `package-lock.json` exist inside `PORTFOLIO/`; pick one package manager and stay consistent (README documents npm or yarn).

## Commands

Run these from `PORTFOLIO/`:

```bash
npm run dev      # next dev — local dev server at http://localhost:3000
npm run build    # next build (production)
npm run start    # next start — serve the production build
npm run lint     # next lint (eslint, config: next/core-web-vitals)
```

There is **no test suite**, no typecheck script (rely on `next build` / editor for TS errors), and no Prettier config.

### Environment variables

No `.env.example` exists. Every integration is **feature-gated on its env var being present** and degrades gracefully when absent (so the site runs locally with none set):

- `RESEND_API_KEY` — contact form email (`src/app/api/send/route.ts`); returns HTTP 500 "Email service not configured" if missing.
- `NEXT_PUBLIC_WS_URL` — socket.io server URL for realtime cursors (`src/contexts/socketio.tsx`); connection is skipped with a console warning if missing. The socket server itself is **not in this repo**.
- `UMAMI_DOMAIN`, `UMAMI_SITE_ID` — analytics `<Script>` in `src/app/layout.tsx`.

## Architecture

### App Router structure

`src/app/` holds the routes. The real experience is the home page (`page.tsx`), a client component that stacks four sections inside `<SmoothScroll>` (Lenis): `HeroSection`, `SkillsSection`, `ProjectsSection`, `ContactSection`. The other routes (`about`, `blog`, `contact`, `projects`) are mostly standalone/secondary pages. Path alias `@/*` → `./src/*` (tsconfig).

**Every page and the API route exports `export const dynamic = 'force-dynamic'`.** This is deliberate — it prevents static-generation timeouts caused by the Spline/3D content. Keep this export when adding new pages that render or transitively import the 3D background.

### The 3D keyboard is the core system: `src/components/animated-background.tsx`

This one large client component owns the entire signature experience and is the most important file to understand:

- Lazy-loads a Spline scene from `public/assets/skills-keyboard.spline` and keeps the `Application` handle in state.
- A `STATES` table defines scale/position/rotation of the keyboard per section (`hero|about|skills|projects|contact`) × device (`desktop|mobile`). GSAP ScrollTriggers keyed on `#skills`, `#projects`, `#contact` element IDs drive `setActiveSection(...)` and tween the keyboard between those states as the user scrolls.
- On section change it also pushes the URL hash (`router.push('/#skills', {scroll:false})`), runs keycap reveal/float animations, and toggles a "bongo cat" frame animation.
- **Tight coupling to the Spline scene by string name.** The code calls `splineApp.findObjectByName(...)` / `getAllObjects()` with hardcoded names — `"keyboard"`, `"keycap"`, `"keycap-desktop"`, `"keycap-mobile"`, `"body"`, `"platform"`, `"bongo-cat"`, `"frame-1"`, `"frame-2"`, `"text-desktop"/"text-desktop-dark"/"text-mobile"/"text-mobile-dark"` — and Spline variables `"heading"` / `"desc"`. Each skill keycap is looked up by the skill's `name` value from the `SKILLS` map. **Renaming any of these in code without matching the `.spline` asset (or vice-versa) silently breaks interactions** — the guarded `if (!obj) return` early-returns mean failures are silent, not thrown.

### Data-driven content lives in `src/data/`

Content is separated from components so customization means editing data, not JSX:

- `config.ts` — site identity: title, descriptions, keywords, `author`, `email`, `site`, social links, computed `ogImg`. Consumed by `layout.tsx` metadata, hero, contact. Currently placeholder ("Huzaif").
- `constants.ts` — `SkillNames` enum + `SKILLS` record (label, description, color, devicon URL). The enum **values must match the keycap object names in the Spline scene** (see coupling note above).
- `projects.tsx` — `projects[]` array where each project's `content` is a getter returning JSX (uses `this.live`/`this.github`). Currently dummy entries with Unsplash images. Note: `src/app/projects/page.tsx` has its **own separate** hardcoded `PROJECTS` list — the two are unrelated.

### Providers & layout composition (`src/app/layout.tsx`)

Nesting order matters: `ThemeProvider` (next-themes, class strategy, `defaultTheme="dark"`) → `Particles` background → `Preloader` → `SocketContextProvider` → `RemoteCursors` → `TooltipProvider` → `Header` / children / `Footer`, plus `Toaster`, `EasterEggs`, `ElasticCursor`.

- **Preloader** (`src/components/preloader/`) shows a GSAP-timed loader for ~2.5s but exposes `bypassLoading()` via context; `AnimatedBackground` calls it from Spline's `onLoad` so the loader clears as soon as 3D is ready. Sections read `usePreloader()` to defer their reveal animations until loading finishes.
- **Realtime cursors** (`src/contexts/socketio.tsx` + `src/components/realtime/`): the socket provider connects only if `NEXT_PUBLIC_WS_URL` is set, tracks a `UserMap` of other visitors, and `RemoteCursors` throttles/emits local mouse position and renders everyone else's cursor. Disabled on mobile (`useMediaQuery`).
- **Easter eggs** (`src/components/easter-eggs.tsx`): devtools-open detection (`use-devtools-open`) prints console art and defines `window.Huzaif` getters; pressing `n` triggers a Nyan Cat. Cosmetic — safe to ignore for most changes.

### Contact form flow

`ContactForm.tsx` (client) POSTs `{fullName, email, message}` to `/api/send`. The route (`src/app/api/send/route.ts`) validates with **Zod**, then sends via **Resend** using the React `EmailTemplate` component, delivering to `config.email`. Errors are returned as `{error}` JSON and surfaced through the shadcn toast (`use-toast`).

### UI components & styling

- `src/components/ui/` mixes **shadcn/ui** (Radix-based: button, card, dialog, dropdown, popover, tabs, toast, tooltip, etc.) with **Aceternity UI** flourishes (`animated-modal`, `floating-dock`, `3d-pin`, `ElasticCursor`, `ace-input`/`ace-textarea`). shadcn config is in `components.json` (`@/components`, `@/lib/utils`, base color slate).
- Tailwind v3 with a real `tailwind.config.ts` (unlike CSS-only v4 setups). It uses HSL CSS-variable theming and a custom plugin (`addVariablesForColors`) that exposes every Tailwind color as a `--color` CSS variable. Merge classes with `cn()` from `@/lib/utils`.
- Some components (header, nav, preloader) use **SCSS modules** (`*.module.scss`, `sass` dependency) rather than Tailwind.
- Motion is layered: **Lenis** for smooth scroll (`src/lib/lenis`, wrapped by `smooth-scroll.tsx`), **GSAP + ScrollTrigger** for the 3D/scroll choreography, **Framer Motion** for component enter/exit and cursors. Reusable reveal animations live in `src/components/reveal-animations.tsx` (`BoxReveal`, `BlurIn`).

### Navigation coupling

`src/components/header/config.ts` defines nav links as hash anchors into the home page (`/#about`, `/#skills`, `/#projects`, `/#contact`) plus `/blogs`. These section IDs (`#skills`, `#projects`, `#contact`) are the same IDs the GSAP ScrollTriggers in `animated-background.tsx` depend on — changing a section's `id` breaks both nav scrolling and the 3D scroll choreography.
