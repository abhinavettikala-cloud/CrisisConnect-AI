# Autonomous Emergency Response & Supply Chain Logistics Swarm — Backend

Node.js, Express, MongoDB/Mongoose, Socket.IO, and 7-agent AI logistics coordination backend for disaster relief distribution.

## 1. Architecture & Guiding Principle

- **AI (Gemini)**: Used strictly for interpreting requests, reviewing emergency priority reasoning, summarizing weather, and writing human-readable plan narratives/risk notes.
- **Deterministic Code**: Used for all stock availability (`quantity - reservedQuantity - distributedQuantity`), warehouse ranking, vehicle capacity (`capacity - currentLoad`), distances (OSRM / Haversine), and atomic resource reservations.
- **Graceful Fallbacks**:
  - If `GEMINI_API_KEY` is missing or Gemini fails, the server starts normally and agents fall back to deterministic rules/summaries.
  - If Open-Meteo is unreachable, `WeatherAgent` returns `status: 'partial'` with `available: false` and a clear warning (never fabricates weather).
  - If OSRM is unreachable, `RouteOptimizationAgent` falls back to straight-line Haversine estimation labelled `estimated: true, verified: false`.

---

## 2. Setup Instructions

### Prerequisites
- Node.js 18+ (tested on Node v24.15.0)
- MongoDB (local `mongod` or MongoDB Atlas)

### Local MongoDB Replica Set (Recommended for Transactions)
Transactions require a replica set. Atlas provides one by default. For local development:
```bash
mongod --replSet rs0 --dbpath /path/to/data
```
Then in `mongosh`:
```js
rs.initiate()
```
If transactions are unavailable (standalone MongoDB), the backend automatically falls back to atomic conditional `findOneAndUpdate` operations with rollback on partial failure.

### Installation & Running
```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```

---

## 3. Environment Variables (`.env.example`)

| Variable | Description | Default |
|---|---|---|
| `PORT` | HTTP & Socket.IO server port | `5000` |
| `NODE_ENV` | `development`, `production`, or `test` | `development` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/emergency_swarm` |
| `JWT_SECRET` | Secret key for signing JWT tokens | *(required in prod)* |
| `JWT_EXPIRES_IN` | JWT expiration duration | `1d` |
| `GEMINI_API_KEY` | Google Gemini API key (optional; deterministic fallback if empty) | `""` |
| `GEMINI_MODEL` | Gemini model name | `gemini-2.0-flash` |
| `FRONTEND_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |
| `OSRM_BASE_URL` | OSRM routing server base URL | `https://router.project-osrm.org` |
| `OPEN_METEO_URL` | Open-Meteo forecast API URL | `https://api.open-meteo.com/v1/forecast` |
| `ENABLE_VEHICLE_SIMULATOR` | Enable simulated GPS movement for active deliveries | `true` |

---

## 4. Demo Credentials (`npm run seed`)

| Role | Email | Password |
|---|---|---|
| `admin` | `admin@demo.com` | `Admin@1234` |
| `operator` | `operator@demo.com` | `Operator@1234` |
| `viewer` | `viewer@demo.com` | `Viewer@1234` |

`npm run seed` is idempotent (clears and reseeds Indian emergency locations, 5 warehouses, 30 supplies across all 6 categories, 12 vehicles, 8 relief requests including the flagship 500-person flood scenario `REQ-2001` and intentional shortage scenario `REQ-2002`, 4 deliveries, and alerts).

---

## 5. REST API Documentation

All responses follow the standard envelope:
```json
{
  "success": true,
  "data": {},
  "message": "Optional status message"
}
```
Errors return:
```json
{
  "success": false,
  "data": null,
  "error": "Descriptive error message"
}
```

### Auth
- `POST /api/auth/register` — Register `operator` or `viewer`
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/profile` — Get current user profile (JWT required)

Sample Login Request:
```json
POST /api/auth/login
{ "email": "admin@demo.com", "password": "Admin@1234" }
```
Sample Response:
```json
{
  "success": true,
  "data": {
    "user": { "name": "Command Administrator", "email": "admin@demo.com", "role": "admin" },
    "token": "<jwt>"
  },
  "message": "Login successful"
}
```

### Emergencies, Supplies, Warehouses, Vehicles, Relief Requests, Deliveries
- `GET, POST /api/emergencies` | `GET, PUT, DELETE /api/emergencies/:id`
- `GET, POST /api/supplies` | `PUT, DELETE /api/supplies/:id` | `GET /api/supplies/availability`
- `GET, POST /api/warehouses` | `GET, PUT /api/warehouses/:id`
- `GET, POST /api/vehicles` | `PUT /api/vehicles/:id` | `GET /api/vehicles/available`
- `GET, POST /api/requests` | `GET, PUT /api/requests/:id`
- `GET, POST /api/deliveries` | `GET /api/deliveries/:id` | `PUT /api/deliveries/:id/status`

### AI Agents & Orchestration
- `GET /api/agents/status` — Status of all 7 agents
- `GET /api/agents/logs` — Paginated `AgentLog` records
- `POST /api/agents/analyze-emergency` — Run `EmergencyAssessmentAgent` + `WeatherAgent`
- `POST /api/agents/coordinate-delivery` — Run full 7-agent workflow and store `WorkflowRun` (`awaiting_approval` or `failed`)
- `POST /api/agents/approve-delivery` — **Admin only**: re-validate, atomically reserve stock & assign vehicle, dispatch delivery
- `POST /api/agents/reject-delivery` — **Admin only**: reject proposed plan

### Dashboard & Health
- `GET /api/dashboard/stats` | `GET /api/dashboard/activities` | `GET /api/dashboard/alerts`
- `GET /api/health` — Public health check (MongoDB state, Gemini mode, external APIs)

---

## 6. Socket.IO Events

Authenticate handshake with `{ auth: { token: "<jwt>" } }`.
Events emitted (each payload includes `at` ISO timestamp):
`emergencyCreated`, `emergencyPriorityUpdated`, `weatherRiskUpdated`, `inventoryUpdated`, `vehicleLocationUpdated`, `agentStatusUpdated`, `deliveryPlanGenerated`, `deliveryApproved`, `deliveryStarted`, `deliveryCompleted`, `newAlert`.

---

## 7. End-to-End Demo Script

1. `POST /api/auth/login` as `admin@demo.com`
2. `POST /api/requests` for 500 affected people needing 200 `food`, 500 `water`, 50 `first-aid`
3. `POST /api/agents/analyze-emergency` -> confirms `Critical` priority & weather telemetry
4. `POST /api/agents/coordinate-delivery` -> returns `readiness: "ready_for_approval"` with warehouse allocations, vehicles, and `verified: false` route
5. `POST /api/agents/approve-delivery` -> reserves stock atomically, assigns vehicle, emits `deliveryStarted`
6. `PUT /api/deliveries/:id/status` with `{ "deliveryStatus": "Delivered" }` -> moves reserved to distributed, frees vehicle, marks request `Completed`, emits `deliveryCompleted`
7. Repeat step 4 on `REQ-2002` (50,000 equipment) -> returns `readiness: "blocked"` with shortage reason and zero resources reserved.

---

## 8. Known Limitations & Verification Notes

- No live municipal road-hazard sensor feed is integrated; routes are marked `verified: false, hazardDataAvailable: false` unless hazard alerts exist in MongoDB.
- Local `mongod` is not installed on this machine, so `npm run dev` and `npm run seed` were not executed against a standalone `127.0.0.1:27017` MongoDB server. Instead, `seedDatabase()`, all REST endpoints, transactions, the 7 agents, Socket.IO events, and the full Section 12 end-to-end flood + shortage scenario were verified via `npm test` (3 suites, 15/15 tests passing) using `mongodb-memory-server` in single-node replica set mode with mocked Open-Meteo/OSRM responses and deterministic Gemini fallback.
