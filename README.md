# Autonomous Emergency Response & Supply Chain Logistics Swarm (Frontend)

An AI-powered emergency response and disaster supply chain logistics platform featuring a cinematic scroll-driven 3D landing experience and a full Command Center application coordinated by seven specialized AI agents with mandatory human-in-the-loop dispatch approval.

## Features

- **Public 3D Landing Page (`/`)**: Single persistent Three.js / React Three Fiber `<Canvas>` with a procedural holographic Earth globe, instanced markers (disaster zones, warehouses, vehicles), animated delivery arcs, and an orbiting 7-agent swarm choreographed via GSAP ScrollTrigger. Includes full non-3D fallbacks for no-WebGL, low-power devices, and `prefers-reduced-motion`.
- **Command Center (`/app/*`)**:
  - **Dashboard (`/app`)**: 6 operational KPI cards, Recharts emergency distribution and supply inventory charts, mini 3D globe, weather conditions (labelled with source and fetched-at timestamp), AI recommendations, agent activity, and recent requests/deliveries.
  - **Live Disaster Map (`/app/map`)**: Toggle between **2D Tactical (Leaflet + OpenStreetMap)** and **3D Globe** views with colored markers for disasters, relief requests, warehouses, relief camps, available vehicles, and active delivery vehicles, plus filters, legend, popups, and honest `No verified hazard data` / `Unverified` route labelling.
  - **Emergency Requests (`/app/emergencies`)**: Validated create-request form, sortable table, priority and status filters, request inspection modal, **Analyze with AI Agents** swarm workflow, and **Approve Dispatch** (with mandatory confirmation modal) / **Reject** controls.
  - **Supply Management (`/app/supplies`)**: Inventory tracking across all six supply categories (available, reserved, distributed), low-stock alerts, warehouse filter, and add/edit/delete modals.
  - **Warehouse Management (`/app/warehouses`)**: Regional warehouse cards, capacity utilization bars, Leaflet depot map, and add/edit modals.
  - **Fleet Management (`/app/fleet`)**: Switchable table and card views for 12+ fleet units with statuses (`Available`, `Assigned`, `On the Way`, `Maintenance`), fuel/load tracking, and add/edit modals.
  - **AI Agent Command Center (`/app/agents`)**: 7 specialized agent cards, interactive 3D agent network graph (click any orb to inspect logs), visual pipeline, readable decision timeline, and honest failed-agent handling (including a `Test Fault` toggle in Mock mode to verify error surfacing).
  - **Delivery Tracking (`/app/deliveries`)**: Active delivery cards with progress bars, ETAs, cargo manifests, status history, 2D route map, and optional 3D route arc view.
  - **Reports & Analytics (`/app/reports`)**: Disaster breakdown, supplies distributed, completion rate, vehicle utilization, response time trend, and warehouse stock charts.
  - **Settings (`/app/settings`)**: Theme selector (Dark / Light), 3D quality (`High` / `Low` / `Off`), Mock vs. Live data mode toggle, and backend endpoint display.

## Setup & Installation

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Environment Variables

Copy `.env.example` to `.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
VITE_USE_MOCK=true
```

No secrets or API keys are stored in frontend code. Only `VITE_` prefixed public endpoints and mode toggles are used.

## Mock Mode vs. Live Backend Mode

- **Mock Mode (`VITE_USE_MOCK=true`, default)**:
  - All API services under `src/services/*` serve realistic, internally consistent in-memory mock data from `src/mock/*` (including the Riverbend Village flood scenario: 500 affected people, 200 food packets, 500 water bottles, 50 first-aid kits).
  - Mock data is visibly labelled with a **Demo data** badge; simulated weather, GPS, and road routes are never presented as real verified telemetry.
  - `src/services/socket.js` runs periodic timers emitting `vehicleLocationUpdated`, `weatherRiskUpdated`, and `agentStatusUpdated` events.
  - No application data is stored in `localStorage` or browser storage.
- **Live Mode (`VITE_USE_MOCK=false`, or toggle in `/app/settings`)**:
  - Every service calls the corresponding REST endpoint on `VITE_API_URL` (`{ success, data, message?, error? }` response envelope) with JWT authentication attached by `src/services/api.js`.
  - Real-time updates connect via `socket.io-client` to `VITE_SOCKET_URL` subscribing to all 11 backend events (`emergencyCreated`, `emergencyPriorityUpdated`, `weatherRiskUpdated`, `inventoryUpdated`, `vehicleLocationUpdated`, `agentStatusUpdated`, `deliveryPlanGenerated`, `deliveryApproved`, `deliveryStarted`, `deliveryCompleted`, `newAlert`).

## Assumptions & Notes

1. **Direct URL access in Mock Mode**: Navigating directly to `/app/*` when `VITE_USE_MOCK=true` automatically initializes the demo operator session so every route works both via the sidebar and via direct URL entry. When `VITE_USE_MOCK=false`, unauthenticated users are redirected to `/login`.
2. **React 19 compatibility**: The workspace runs React 19 with `@react-three/fiber@^9`, `@react-three/drei@^10`, `@react-three/postprocessing@^3`, and `react-leaflet@^5`, preserving full API compatibility with the specified stack.
3. **Vite Config**: The workspace uses `vite.config.ts` with Tailwind CSS v4 (`@tailwindcss/vite`) and includes `tailwind.config.js` to match the exact folder layout in Section 7.
