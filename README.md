# SafarBus Web

Modern intercity bus ticket booking frontend built with Next.js, React, TypeScript, Tailwind CSS, Framer Motion, and Lucide React.

SafarBus Web provides the complete frontend interface across home discovery, route search, seat selection, checkout details, booking history views, traveler account management, rewards, support, and policy pages, designed for South Salmara-Mankachar, Goalpara, and Guwahati routes.

> **Backend Status:** Currently configured in frontend-only mode (`IS_BACKEND_CONNECTED = false`). Profile details, user preferences, recent searches, and saved travelers persist locally via browser `localStorage`, while live operator schedules, seat locking, payments, ticket delivery, coupons, and support submissions are isolated behind [src/services/safarBackend.ts](src/services/safarBackend.ts) for future Supabase integration.

---

## Technology Stack

- **Framework:** Next.js `16.5.1` (App Router, Turbopack, Cache Components & Partial Prefetching)
- **UI & Language:** React `19.3.1`, TypeScript
- **Styling:** Tailwind CSS `4.3.3`
- **Motion:** Framer Motion `^15.0.2`
- **Icons:** Lucide React `^1.89.0`

---

## Routes & Architecture

| Route | Purpose |
| :--- | :--- |
| `/` | Parallax Hero, scenic coach progress indicator, city/date route search form, Recent Searches, Special Offers empty/carousel state, Boarding Hubs |
| `/search` | Route summary header, date strip switcher, Sort dropdown & filter chips, backend integration pending / live results view |
| `/bus/[id]` | Seat selection layout interface (`SeatLayoutGrid`), coach details sheet (`BusDetailsSheet`), and offline fallback state |
| `/checkout` | 3-step traveler info checkout form, contact & saved-passenger quick fill, validation alerts |
| `/bookings` | Upcoming, Completed, and Cancelled journey tabs and E-Ticket preview modal (`ETicketModal`) |
| `/account` | Editable profile, saved travelers CRUD (`Add` / `Edit` / `Delete`), language (`en` / `as`) & seat preferences, local data reset |
| `/rewards` | Coupons & vouchers page ready for Supabase integration |
| `/support` | Interactive FAQ accordion and validated support inquiry form |
| `/legal` | Tabbed Privacy Policy and Terms of Service |

### Key Shared Modules

- `src/context/SafarBusContext.tsx` — Memoized application state, toast notifications, and `localStorage` sync via `src/services/localStorageService.ts`.
- `src/services/safarBackend.ts` — Typed integration adapter (`IS_BACKEND_CONNECTED = false`) separating backend-dependent operations from UI components.
- `src/components/motion/MotionPrimitives.tsx` — Shared viewport/reduced-motion environment hook (`useSharedMotionEnv`) and reusable scroll-reveal components (`RevealSection`, `RevealCard`, `RevealHeading`, `StaggerContainer`, `StaggerItem`).
- `src/components/motion/HeroParallax.tsx` — Scroll-linked Hero parallax layers and top progress hairline.
- `src/components/motion/ScenicBusAnimation.tsx` — Scroll-synchronized moving coach illustration with wheel rotation.
- `src/components/motion/SafarButton.tsx` — Unified tactile button & link micro-interactions with contained ripple and accessible focus rings.

---

## Getting Started

### Prerequisites

- Node.js `20+`
- npm `10+`

### Installation

```bash
npm install
```

### Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Verification & Production Build

Run TypeScript type checking:

```bash
npx tsc --noEmit
```

Run ESLint:

```bash
npm run lint
```

Create an optimized production build and start the production server:

```bash
npm run build
npm start
```
