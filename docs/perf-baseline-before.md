# Performance Baseline Audit ("Before" Snapshot)

- **Date:** 2026-12-14 (UTC: `2026-12-13T22:54Z`)
- **Audited Production URL:** `https://ebrarhosgul.com` (redirects to `https://www.ebrarhosgul.com/`)
- **Framework / Build:** Next.js `16.1.6` (Turbopack), React `19.2.0`
- **Audit Tooling:** Lighthouse `13.8.0` (headless Chrome, Mobile default throttled & `--preset=desktop`), local `npm run build`, and static asset inspection.

---

## 1. Executive Summary (Mobile vs. Desktop)

| Metric / Category | Before (Mobile) | Before (Desktop) | After (Mobile) | After (Desktop) |
| --- | --- | --- | --- | --- |
| **Performance Score** | **61** | **91** | — | — |
| **Accessibility Score** | 100 | 100 | — | — |
| **Best Practices Score** | 96 | 96 | — | — |
| **SEO Score** | 100 | 100 | — | — |
| **First Contentful Paint (FCP)** | **2.1 s** (2,121 ms) | **0.8 s** (794 ms) | — | — |
| **Largest Contentful Paint (LCP)** | **2.1 s** (2,121 ms) | **0.8 s** (794 ms) | — | — |
| **Total Blocking Time (TBT)** | **2,910 ms** (2,914 ms) | **0 ms** | — | — |
| **Cumulative Layout Shift (CLS)** | **0** | **0.001** | — | — |
| **Speed Index (SI)** | **6.9 s** (6,888 ms) | **3.5 s** (3,474 ms) | — | — |
| **Time to Interactive (TTI)** | **8.1 s** (8,076 ms) | **0.8 s** (794 ms) | — | — |
| **Total Byte Weight** | **1,359 KiB** (1,391,407 B) | **1,966 KiB** (2,013,109 B) | — | — |
| **Main-Thread Work** | **8.1 s** | **0.8 s** | — | — |
| **JS Bootup Time** | **5.9 s** | **0.2 s** | — | — |
| **Unused JavaScript** | **239 KiB** | **216 KiB** | — | — |

### LCP Element & Breakdown
- **LCP Element (Mobile & Desktop):** `main > section#hero > div.hero-content > h1.title` (`Architecting Digital Perfection`)
- **Mobile LCP Subparts:** TTFB `776.5 ms` | Element Render Delay `1,514.4 ms`
- **Desktop LCP Subparts:** TTFB `576.8 ms` | Element Render Delay `576.7 ms`

---

## 2. Top 5 Performance Bottlenecks (Ranked by Real User Impact)

### 1. Massive Mobile Main-Thread Blocking & Hydration Long Tasks (TBT: 2,910 ms)
- **Impact:** Mobile TBT is **2,910 ms** (failing Core Web Vitals threshold of 200 ms by >14×) and TTI is pushed to **8.1 s**. Main-thread work totals **8.1 s** (`5,821.4 ms` Script Evaluation).
- **Evidence:**
  - Lighthouse `long-tasks` reports **6 long tasks > 50 ms** on Mobile, led by a **2,364 ms** task in `_next/static/chunks/69be39811437728d.js` (`react-dom` / Next.js runtime), plus `733 ms` (unattributable), `168 ms` in `7a962b7bebee46aa.js` (GSAP), `128 ms`, `97 ms` in `c2ece69b6da60b8c.js` (Three.js/R3F), and `51 ms` in `gtag/js`.
  - Lighthouse `bootup-time` totals **5.9 s** on Mobile (`4,982.8 ms` in `69be39811437728d.js`, `825.7 ms` in `7a962b7bebee46aa.js`, `620.4 ms` in `c2ece69b6da60b8c.js`).
  - `app/page.tsx` mounts `<Hero />` eagerly with client-side GSAP `SplitText` (`components/Hero/Hero.tsx`) and `next/dynamic` Three.js/R3F (`components/Hero/Beams.tsx`), while `SkillsManifesto`, `About`, `Projects`, and `Contact` are all `'use client'` trees.

### 2. Heavy 3D/WebGL & Animation Client Bundles (239 KiB Unused JS on Mobile)
- **Impact:** Heavy JavaScript payload (`675.5 KB` transferred scripts across 17 requests on Mobile) inflates parse/eval time and leaves **239 KiB** (Mobile) / **216 KiB** (Desktop) unused on initial load.
- **Evidence (`.next/static/chunks/` & `package.json`):**
  - `c2ece69b6da60b8c.js`: **858 KiB** raw (`878,788 B` / `238.9 KB` transferred) — contains `three` (`^0.182.0`), `@react-three/fiber` (`^9.5.0`), `@react-three/drei` (`^10.7.7`); **121.6 KB (51.0%)** unused on initial load.
  - `69be39811437728d.js`: **218 KiB** raw (`223,454 B` / `71.5 KB` transferred) — `react-dom` / Next runtime; **22.1 KB (31.0%)** unused.
  - `7a962b7bebee46aa.js`: **120 KiB** raw (`123,117 B` / `50.5 KB` transferred) — `gsap` (`^3.13.0`), `ScrollTrigger`, `SplitText` (`lib/gsap.ts:6` imports `{ SplitText } from 'gsap/all'`); **22.2 KB (44.1%)** unused on Mobile.
  - `https://www.googletagmanager.com/gtag/js?id=G-MR4CVKCYJD`: `185.7 KB` transferred; **78.4 KB (42.3%)** unused.
  - `ogl` (`^1.0.11`) is also bundled for `components/About/LightRays.tsx` alongside Three.js in `Beams.tsx` (two separate WebGL stacks).

### 3. Eager Off-Screen Video & Image Fetching Below the Fold
- **Impact:** On initial page load (viewport at `y = 0`, showing only Hero), **569.5 KB** of `<video>` media on Mobile (**645.6 KB** on Desktop) and **556.7 KB** of below-the-fold images on Desktop are downloaded immediately, competing with Hero resources and inflating Speed Index (**6.9 s** Mobile / **3.5 s** Desktop).
- **Evidence:**
  - `components/Projects/index.tsx` (`MobileVideoCard`, line 55) and `components/Projects/ProjectShowcase.tsx` (line 85) render `<video preload="metadata">` without `poster` attributes. On Mobile, all 4 `MobileVideoCard` instances mount at once, causing `public/videos/skytrack.webm` alone to transfer **531.3 KB** on initial load, plus range requests for `skytrack.mp4`, `resume-analyzer.webm`, `resume-analyzer.mp4`, `n8n.mp4`, and `macbook-landing.mp4`.
  - `components/About/index.tsx` (lines 168–175, 257–265) uses `<Image fill ... />` for `worldMap` (`413,280 B`) and `photo` (`2,544,405 B`) **without a `sizes` prop**. Next.js defaults `fill` without `sizes` to `100vw`, serving `w=1920` variants (`187.2 KB` for `world-map.png` and `359.0 KB` for `photo.jpeg`) on Desktop even though both sit inside small `md:col-span-1` Bento cards.

### 4. Apex-to-WWW Redirect Latency (+850 ms Mobile / +340 ms Desktop)
- **Impact:** Every navigation to `https://ebrarhosgul.com` incurs an extra round-trip redirect to `https://www.ebrarhosgul.com/`, directly adding to TTFB (`776.5 ms` Mobile / `576.8 ms` Desktop) and delaying FCP/LCP.
- **Evidence:** Lighthouse `redirects` audit reports **850 ms** estimated savings on Mobile and **340 ms** on Desktop (`finalDisplayedUrl: https://www.ebrarhosgul.com/`).

### 5. Hero Visual/Text Animation Desync & Failing External Noise Asset
- **Impact:** Hero text (`h1.title`) experiences **1,514 ms** Element Render Delay on Mobile (`576.7 ms` on Desktop) and animates independently of the WebGL `Beams` background. Additionally, external asset requests fail with HTTP 402 (reducing Best Practices to 96).
- **Evidence:**
  - `components/Hero/Hero.tsx` (lines 11–23, 28–111): `Beams` is loaded via `next/dynamic(..., { ssr: false })` with no readiness callback, while `useGSAP` runs `gsap.timeline({ delay: 0.2 })` + `SplitText` immediately on mount.
  - `components/SkillsManifesto/shared.tsx:52` and `components/SkillsManifesto/Mobile.tsx:82` reference `https://grainy-gradients.vercel.app/noise.svg`, which returns **HTTP 402** in Lighthouse `errors-in-console`.

---

## 3. Production Build & Client Bundle Analysis

`npm run build` (`next build` with Next.js 16.1.6 Turbopack) completed cleanly. Note: Next.js 16 Turbopack outputs the static route table without legacy `Size / First Load JS` columns; chunk sizes below are measured directly from `.next/static/chunks/`.

### Route Table (`next build`)
```text
Route (app)
┌ ○ /
├ ○ /_not-found
├ ○ /manifest.webmanifest
├ ○ /robots.txt
└ ○ /sitemap.xml

○  (Static)  prerendered as static content
```

### Largest Production JS Chunks (`.next/static/chunks/`)
| Chunk File | Raw Size | Transferred (LH) | Primary Contents / Role |
| --- | --- | --- | --- |
| `c2ece69b6da60b8c.js` | 858 KiB (`878,788 B`) | `238.9 KB` | `three`, `@react-three/fiber`, `@react-three/drei` (`Beams.tsx`) |
| `69be39811437728d.js` | 218 KiB (`223,454 B`) | `71.5 KB` | `react-dom` / Next.js client runtime |
| `7a962b7bebee46aa.js` | 120 KiB (`123,117 B`) | `50.5 KB` | `gsap`, `ScrollTrigger`, `SplitText` (`lib/gsap.ts`) |
| `a6dad97d9634a72d.js` | 110 KiB (`112,541 B`) | — | App/client shared chunk |
| `8518eb82bbbbfe0b.js` | 90 KiB | — | Client chunk |
| `c53b38130cf19dc7.js` | 67 KiB | — | Client chunk |
| `879fb4c2c4d75c76.js` | 63 KiB | — | Client chunk |

### Client Components (`'use client'`)
- `components/Hero/Hero.tsx` (GSAP + `SplitText`, `react-icons/fa`, dynamic `Beams`)
- `components/Navbar.tsx`
- `components/HashScrollHandler.tsx`
- `components/SkillsManifesto/index.tsx`
- `components/About/index.tsx` (GSAP `ScrollTrigger`, `LightRays` via `ogl`, `TechStack`, `next/image`)
- `components/About/TechStack.tsx` (`react-icons/fa`, `react-icons/si`)
- `components/Projects/index.tsx` (GSAP `ScrollTrigger`, `react-icons/si`, `MobileVideoCard`)
- `components/Projects/ProjectShowcase.tsx`
- `components/Contact/index.tsx` (GSAP, `react-hook-form` / `useActionState`)
- `components/Footer/SocialLinks.tsx`

---

## 4. Static Asset & Media Audit

### Files > 100 KB in `public/` and `assets/` (Sorted by Size Descending)

| File Path | Exact Size (Bytes) | Human Size | Usage & Optimization Status |
| --- | --- | --- | --- |
| `public/videos/skytrack.mp4` | `3,936,372` | 3.75 MiB | `Projects` (`PROJECTS_DATA[0]`) — `<video preload="metadata">`, no `poster` |
| `public/videos/resume-analyzer.webm` | `3,700,147` | 3.53 MiB | `Projects` (`PROJECTS_DATA[1]`) — `<video preload="metadata">`, no `poster` |
| `public/videos/resume-analyzer.mp4` | `3,448,989` | 3.29 MiB | `Projects` (`PROJECTS_DATA[1]`) — `<video preload="metadata">`, no `poster` |
| `public/videos/macbook-landing.mp4` | `3,036,114` | 2.90 MiB | `Projects` (`PROJECTS_DATA[3]`) — `<video preload="metadata">`, no `poster` |
| `public/videos/macbook-landing.webm` | `2,662,005` | 2.54 MiB | `Projects` (`PROJECTS_DATA[3]`) — `<video preload="metadata">`, no `poster` |
| `assets/images/photo.jpeg` | `2,544,405` | 2.43 MiB | `About/index.tsx` — `next/image` `fill` + `placeholder="blur"`, **missing `sizes`** (serves `w=1920`, `359 KB`) |
| `public/videos/skytrack.webm` | `530,771` | 518 KiB | `Projects` (`PROJECTS_DATA[0]`) — **531 KB** eagerly transferred on Mobile initial load |
| `public/images/og-image.png` | `516,415` | 504 KiB | `app/layout.tsx` OpenGraph / Twitter metadata image |
| `assets/images/world-map.png` | `413,280` | 404 KiB | `About/index.tsx` — `next/image` `fill` + `placeholder="blur"`, **missing `sizes`** (serves `w=1920`, `187 KB`) |
| `public/videos/n8n.webm` | `308,270` | 301 KiB | `Projects` (`PROJECTS_DATA[2]`) — `<video preload="metadata">`, no `poster` |
| `public/videos/n8n.mp4` | `269,168` | 263 KiB | `Projects` (`PROJECTS_DATA[2]`) — `<video preload="metadata">`, no `poster` |
| `assets/images/mail-sending.webp` | `253,596` | 248 KiB | `Contact/index.tsx` — `next/image` |
| `assets/images/profile-cutout.png` | `119,375` | 117 KiB | `About/index.tsx` — `next/image` + `placeholder="blur"` (serves `10.4 KB` optimized) |

*(Smaller assets: `public/images/icon-512.png` at `40,130 B`, `public/images/icon-192.png` at `14,597 B`.)*

---

## 5. Hero & Animation Sync Diagnosis

1. **Uncoordinated Async WebGL vs. GSAP Text Timeline (`components/Hero/Hero.tsx` & `Beams.tsx`):**
   - `Beams` (`components/Hero/Beams.tsx`) is imported via `next/dynamic(() => import('./Beams'), { ssr: false })` (`Hero.tsx:11-23`). Because it depends on `three` + `@react-three/fiber` + `@react-three/drei` (**858 KiB** raw chunk) and compiles custom `THREE.MeshStandardMaterial` physical shaders + `createStackedPlanesBufferGeometry` on mount, its first rendered frame is delayed until JS download, React hydration, and WebGL initialization complete.
   - Meanwhile, `useGSAP` (`Hero.tsx:28-111`) fires `gsap.timeline({ delay: 0.2 })` immediately upon `Hero` mount, splitting `.title` and `.subtitle` with `SplitText` and animating them in. There is **no readiness handshake** between `Beams` and the GSAP timeline, causing the text reveal and 3D beams background to appear out of sync—especially on mobile where main-thread hydration stalls (`2,364 ms` long task).
   - Additionally, `Hero.tsx:119` evaluates `isMobileDevice() ? 8 : 20` during render, risking a React SSR/client prop mismatch if device detection differs from server render.

2. **GSAP Bundle & ScrollTrigger Setup (`lib/gsap.ts`):**
   - `lib/gsap.ts:6` uses `import { SplitText } from 'gsap/all'`. While Turbopack tree-shakes part of it, `7a962b7bebee46aa.js` is still **120 KiB** raw (`50.5 KB` transferred) with **44.1% unused** on Mobile initial load.

3. **GPU/CPU Loops & Background Timers:**
   - **`components/Hero/Beams.tsx` (`CanvasWrapper`, lines 86–123):** Properly uses `IntersectionObserver` (`rootMargin: '200px'`) to toggle `frameloop={isInView ? 'always' : 'never'}`, so it stops rendering when scrolled >200px past Hero. However, while in view, it runs a continuous `always` `useFrame` loop executing `cnoise` finite-difference normal calculations (`getNormal` evaluates `getPos` 3× per vertex) plus per-fragment `noise(gl_FragCoord.xy)` on a physical lighting shader.
   - **`components/About/LightRays.tsx` (lines 249–291):** Properly uses `IntersectionObserver` (`threshold: 0`) to `cancelAnimationFrame` when off-screen, so it does not loop when scrolled out of view. When in view, it runs a full-screen `precision highp float` OGL fragment shader (`dpr` capped at `0.5` on mobile, `1.5` on desktop).
   - **`components/About/index.tsx` (`CurrentTime`, lines 29–55):** Runs `setInterval(updateTime, 1000)` unconditionally on mount for the entire page lifecycle—even when `About` is off-screen or on mobile viewports where its parent `<Card className="hidden md:flex ...">` is hidden via CSS (`display: none`).
