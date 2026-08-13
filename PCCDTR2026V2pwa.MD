# Pagbilao Command Center - DTR Tracker System Specification Manual (V2.0 PWA & Vercel)

This comprehensive document specifies the exact architectures, business logics, file paths, Progressive Web App (PWA) specifications, responsive layout strategies, Vercel deployment setups, and flow blueprints of the **Pagbilao Command Center (PCC) Daily Time Record (DTR) System (V2.0 PWA)** with a detailed plan to guide any developer or AI through rebuilding it from scratch.

---

## 1. System Purpose & V2.0 PWA Architecture

The **Pagbilao Command Center (PCC) Daily Time Record (DTR) System (V2.0 PWA)** is an enterprise-grade, full-stack, Progressive Web App designed for municipal workforce time and attendance tracking. It provides a seamless, native-like experience across desktop PCs, tablet station kiosks, and personal Android/iOS mobile devices.

### Key V2.0 PWA & Vercel Capabilities
1. **Progressive Web App (PWA) Integration**:
   - **Web App Manifest (`/public/manifest.json`)**: Configures app display mode as `standalone`, sets theme colors (`#171717` / `#059669`), and registers high-resolution app launcher icons.
   - **PCC Brand Icon**: Utilizes the official PCC emblem saved locally inside `/public/logo.png` for home screen launcher icons, splash screen display, and header branding.
   - **Service Worker (`/public/sw.js`)**: Network-first caching strategy providing offline resilience and fast load times without interfering with real-time Firebase API calls or scan transactions.
   - **Standalone Mobile Experience**: Removes browser URL bars, navigation chrome, and tabs on iOS and Android when added to home screen.
2. **Vercel & GitHub Deployment Configuration**:
   - **Serverless API Wrapper (`/api/index.ts`)**: Forwards Vercel routing entries to the unified Express server.
   - **Routing Specification (`/vercel.json`)**: Configures rewrite rules so `/api/*` goes directly to the Express server and all remaining paths serve the static client-side React single-page application.
   - **Server Bypassing (`/server.ts`)**: Automatically bypasses local listener setup (`app.listen`) when running in Vercel's serverless runtime environment.
3. **Proportional & Balanced Cross-Device UI**:
   - **Mobile (Phones)**: Vertical flex stacking, responsive text sizes, touch-optimized minimum 44px tap targets, and scrollable horizontal tabs (`AdminModal.tsx`, `ReportModal.tsx`).
   - **Tablets (Kiosk View)**: Auto-scaling wall-mounted display mode (`/?kiosk=true`) with live ticking GMT+8 clock and rolling cryptographic QR code.
   - **PC / Ultra-Wide Displays**: Multi-column grid views (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-5`), constrained max-widths (`max-w-6xl`, `max-w-7xl`), and clean sidebar/card layouts.
4. **Firebase Firestore Database Engine**:
   - Google Cloud Firebase Firestore backend with structured blueprint schemas (`firebase-blueprint.json`) and security rules (`firestore.rules`).
   - Standardized CRUD operations and diagnostic error handling (`/src/lib/firebase.ts`).
5. **Administrative Console & Standalone Session Controls**:
   - Standalone red **Logout** control in `AdminModal.tsx` for instant credential session termination (`isAuthenticated: false`).
   - Employee roster spreadsheet editor, time audit logs viewer, and active shift monitoring.
6. **Active Duty Crew Panel**:
   - Real-time active personnel list in `App.tsx` displaying personnel with open shift sessions (`logout_at === null`).

---

## 2. PWA Specification Blueprint

### A. Web App Manifest (`/public/manifest.json`)
```json
{
  "short_name": "PCC DTR",
  "name": "Pagbilao Command Center DTR Tracking System",
  "description": "Daily Time Record and Attendance System for Pagbilao Command Center Personnel",
  "icons": [
    {
      "src": "/logo.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "/logo.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "/logo.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "maskable"
    }
  ],
  "start_url": "/",
  "background_color": "#171717",
  "theme_color": "#171717",
  "display": "standalone",
  "orientation": "any"
}
```

### B. Service Worker Architecture (`/public/sw.js`)
- **Strategy**: Network-First with Cache Fallback for static assets (HTML, CSS, JS, local logo).
- **Exclusions**: Never cache dynamic API requests (`/api/*`) or direct Firestore database connections.
```javascript
const CACHE_NAME = 'pcc-dtr-cache-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/logo.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => 
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;
  if (
    url.includes('/api/') || 
    url.includes('firestore.googleapis.com') || 
    url.includes('identitytoolkit.googleapis.com') ||
    event.request.method !== 'GET'
  ) {
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
```

### C. Registration & Head Tags (`/index.html`)
```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <meta name="theme-color" content="#171717" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="PCC DTR" />
    <link rel="apple-touch-icon" href="/logo.png" />
    <link rel="manifest" href="/manifest.json" />
    <link rel="icon" type="image/png" href="/logo.png" />
    <title>PCC DTR 2026</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
    <script>
      if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
        window.addEventListener('load', () => {
          navigator.serviceWorker.register('/sw.js').catch((err) => {
            console.log('SW registration deferred:', err);
          });
        });
      }
    </script>
  </body>
</html>
```

---

## 3. Vercel Serverless Function Deployment Blueprint

### A. Vercel Configuration (`/vercel.json`)
```json
{
  "version": 2,
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

### B. Express App Handler (`/api/index.ts`)
```typescript
import app from "../server";
export default app;
```

---

## 4. Complete Project File Tree Structure

```
/
├── vercel.json                    # Routing and deployment rules for Vercel
├── package.json                   # Build dependencies and scripts
├── tsconfig.json                  # TypeScript compiler settings
├── server.ts                      # Express API backend & Vite dev server
├── firestore.rules                # Firebase Security Rules
├── firebase-blueprint.json        # Database schema definitions
├── firebase-applet-config.json    # Provisioned Firebase credentials
├── index.html                     # Entry point with PWA meta & SW registration
├── PCCDTR2026V2pwa.MD             # System Specification Manual (This Document)
├── api/
│   └── index.ts                   # Vercel entry point function
├── public/
│   ├── manifest.json              # Web App Manifest for PWA installation
│   ├── sw.js                      # Service Worker for PWA caching
│   └── logo.png                   # Official local PCC emblem
├── src/
│   ├── main.tsx                   # React root launcher
│   ├── index.css                  # Tailwind styles and custom utilities
│   ├── types.ts                   # Interfaces (Employee, Attendance, AttendanceSession)
│   ├── App.tsx                    # Main layout, Active Duty Crew panel & state manager
│   ├── lib/
│   │   ├── firebase.ts            # Firestore client SDK helper functions
│   │   ├── shiftLogic.ts          # Shift time and tardiness calculations
│   │   └── seedEmployees.ts       # Default roster fallback list
│   └── components/
│       ├── TopNav.tsx             # Universal responsive navigation header
│       ├── AttendanceCard.tsx     # Main clock-in / clock-out card & device pairing
│       ├── AdminModal.tsx         # Roster & Audit log console with Red Logout
│       ├── ReportModal.tsx        # Monthly report generator modal with Excel/Print
│       ├── KioskView.tsx          # Wall-mounted station broadcast UI
│       └── QRScanner.tsx          # Mobile camera viewfinder modal
```

---

## 5. Step-by-Step System Rebuild Plan

1. **Setup Core Files & PWA Config**:
   - Create `package.json`, `index.html`, `/public/manifest.json`, and `/public/sw.js`.
   - Ensure local `/public/logo.png` is cached in `sw.js` and loaded in `manifest.json`.
2. **Setup Vercel Serverless Wrappers**:
   - Create `/vercel.json` routing rules and `/api/index.ts` handler redirect.
3. **Setup Firebase Database**:
   - Define `/firebase-blueprint.json` schemas and `/firestore.rules` security policies.
   - Implement Firestore client helpers in `/src/lib/firebase.ts`.
4. **Build Core Logic Libraries**:
   - Implement `/src/lib/shiftLogic.ts` for shift math and `/src/lib/seedEmployees.ts` for default personnel seeding.
5. **Develop Backend API (`server.ts`)**:
   - Express server handling `/api/scan` requests, wrapping dynamic routes, and bypassing listeners if `process.env.VERCEL` is active.
6. **Implement Responsive UI Components**:
   - `TopNav.tsx`: Header with brand logo, iframe install coordinator, and responsive action buttons.
   - `AttendanceCard.tsx`: Live GMT+8 clock, mobile-friendly device pairing form, and scan triggers.
   - `QRScanner.tsx`: HTML5 camera viewfinder.
   - `KioskView.tsx`: Rolling station QR broadcaster for kiosk tablets.
   - `AdminModal.tsx`: Dashboard with standalone red logout button, scrollable tabs, employee roster editor, and read-only audit logs.
   - `ReportModal.tsx`: Monthly attendance report modal with responsive filter grid and Excel/Print exports.
7. **Integrate App & Compile**:
   - Assemble state in `App.tsx` and run build verification (`npm run build`).

---
*Verified and compiled for the Pagbilao Command Center DTR System (V2.0 PWA & Vercel).*
