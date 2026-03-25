# Happy Delivery - System Architecture

## Overview

Happy Delivery is a real-time peer-to-peer delivery platform. Any user can act as a sender (requesting a delivery) or a delivery partner (fulfilling requests). The system uses a dual-role model where role switching is seamless within a single account.

---

## Technology Stack

### Frontend
- **React 18** with React Router v6
- **Tailwind CSS** for styling (yellow palette design system)
- **Leaflet + React-Leaflet** for interactive maps
- **Axios** for REST API calls (with exponential backoff retry interceptor)
- **Socket.IO client** for real-time location broadcasting
- **Supabase JS client** for real-time Postgres subscriptions (delivery status, chat messages)

### Backend
- **Node.js + Express** REST API
- **Socket.IO** for WebSocket connections (location updates, delivery events, typing indicators)
- **Multer + Sharp** for image upload processing
- **Helmet** for HTTP security headers
- **CORS** with strict origin allowlist (no wildcard fallback)
- **express-rate-limit** for API throttling (100 req/15min per IP)
- **Joi** for schema-based input validation on all endpoints
- **Winston** for structured JSON logging (file transports in production)

### Database and Auth
- **Supabase PostgreSQL** — all persistent data
- **Supabase Auth** — JWT-based authentication (email + password)
- **Supabase Storage** — delivery image uploads (`delivery-images` bucket)
- **Supabase Realtime** — Postgres change subscriptions for live UI updates
- **Row-Level Security (RLS)** — enforced at the Postgres level on all tables

### Deployment
- **Vercel** — both frontend (static build) and backend (Node.js serverless function via `@vercel/node`)
- **Supabase Cloud** — managed Postgres + Auth + Storage + Realtime

---

## Database Schema

### Tables

**users**
```
id (uuid, PK, references auth.users)
full_name (text)
email (text)
phone (text)
current_location_lat (float)
current_location_lng (float)
is_available (boolean)
reward_points (integer)
created_at, updated_at (timestamptz)
```

**deliveries**
```
id (uuid, PK)
sender_id (uuid, FK -> users)
delivery_partner_id (uuid, FK -> users, nullable)
item_name (text)
item_description (text)
source_address (text)
source_lat, source_lng (float)
destination_address (text)
destination_lat, destination_lng (float)
distance (float)
time_limit (integer, minutes)
delivery_amount (numeric)
phone (text)
status (enum: pending|accepted|picked_up|in_transit|delivered|completed|cancelled|disputed)
item_photo_url (text)
delivery_photo_url (text)
item_verified (boolean)
item_verified_at (timestamptz)
cancellation_reason (text)
cancelled_by (uuid)
cancelled_at (timestamptz)
delivered_at (timestamptz)
completed_at (timestamptz)
created_at, updated_at (timestamptz)
```

**chats**
```
id (uuid, PK)
delivery_id (uuid, FK -> deliveries)
sender_id (uuid, FK -> users)
delivery_partner_id (uuid, FK -> users)
agreed_amount (numeric, nullable)
created_at, updated_at (timestamptz)
```

**messages**
```
id (uuid, PK)
chat_id (uuid, FK -> chats)
sender_id (uuid, FK -> users)
content (text)
is_system (boolean)
created_at (timestamptz)
```

**notifications**
```
id (uuid, PK)
user_id (uuid, FK -> users)
title (text)
message (text)
type (text)
delivery_id (uuid, nullable)
is_read (boolean)
created_at (timestamptz)
```

**rewards**
```
id (uuid, PK)
user_id (uuid, FK -> users)
delivery_id (uuid, FK -> deliveries)
points (integer)
action (text)
created_at (timestamptz)
```

### Row-Level Security

RLS is enabled on all tables. Key policies:
- **users**: Users can read and update their own row only.
- **deliveries**: Senders can read/write deliveries where `sender_id = auth.uid()`. Partners can read deliveries where `delivery_partner_id = auth.uid()`. Pending deliveries are readable by all authenticated users for discovery.
- **chats/messages**: Only the sender and delivery partner of a delivery can access the associated chat and messages.
- **notifications/rewards**: Users can only see their own records.

---

## Backend Authentication Architecture

The backend uses a dual-client Supabase pattern:

**`supabaseAdmin`** (service role key) is used only for:
- Token verification via `supabase.auth.getUser(token)`
- Storage uploads (images require service-level bucket access)
- Finding nearby available partners across all users

**`createUserClient(token)`** (anon key + user JWT) is used for all user-scoped database operations. This client authenticates as the requesting user so all RLS policies are enforced. It is created per-request in `middleware/auth.js` and attached to `req.supabase`.

This dual pattern ensures that even if the backend logic has a bug, the database layer enforces per-user data isolation.

---

## Real-Time Architecture

### Channel 1: Supabase Postgres Realtime (for data state changes)
- **Delivery status**: `Sender.jsx` subscribes to `postgres_changes` on `deliveries` filtered to `id=eq.{deliveryId}`.
- **Partner delivery monitoring**: `DeliveryPartner.jsx` subscribes to changes on `deliveries` filtered to `delivery_partner_id=eq.{userId}`.
- **Chat messages**: `ChatInterface.jsx` subscribes to `INSERT` events on `messages` filtered to `chat_id=eq.{chatId}`.
- **Chat updates**: `ChatInterface.jsx` subscribes to `UPDATE` events on `chats` for agreed amount changes.

### Channel 2: Socket.IO (for ephemeral events)
- **Location broadcasting**: Partner emits `location-update`; sender receives `location-updated` for map updates.
- **Delivery lifecycle events**: `delivery-created`, `delivery-accepted`, `delivery-cancelled`, `item-verified`, `delivery-completed` broadcast to user rooms (`user:{userId}`) and delivery rooms (`delivery:{deliveryId}`).
- **Typing indicators**: `typing` events broadcast within delivery rooms.
- **Amount negotiation**: `pin-amount` and `confirm-amount` update the chat's `agreed_amount` and broadcast to the delivery room.

Socket connections require a valid JWT in `socket.handshake.auth.token`. The server disconnects any unauthenticated connection immediately before any event handler runs.

---

## Delivery Workflow

```
Sender creates delivery request
        |
        v
Status: PENDING  <--- Visible to nearby delivery partners via GET /api/deliveries/nearby
        |
        | Partner calls PUT /api/deliveries/:id/accept
        | (atomic DB update — prevents double-accept race condition)
        v
Status: ACCEPTED  <--- Chat created, system message sent with initial amount
        |
        | Partner uploads item photo (POST /api/deliveries/upload-image)
        v
Sender sees photo for verification
        |
        | Sender approves via Supabase direct update
        v
Status: PICKED_UP
        |
        | Partner delivers and uploads proof photo
        v
Status: DELIVERED  <--- Sender sees delivery proof
        |
        | Sender confirms receipt
        v
Status: COMPLETED
        | (or)
        v
Status: DISPUTED  <--- Opened by sender if item not received
```

---

## Security Architecture

### Transport Security
- All traffic over HTTPS (Vercel and Supabase Cloud enforce TLS)
- Helmet sets HSTS, X-Frame-Options, X-Content-Type-Options, and related headers

### Authentication
- Supabase JWT tokens verified on every REST request and Socket.IO connection
- Unauthenticated sockets are disconnected at the `connection` event before any handler runs

### Authorization
- REST: `verifyToken` middleware applied to all `/api/` routes
- Database: Supabase RLS enforces per-user access even if backend is bypassed
- The service role key is never used for user-scoped queries

### Input Validation
- All REST endpoints validated by Joi schemas (coordinate bounds, UUID format, string length limits)
- Socket event handlers validate coordinate bounds and numeric ranges
- File uploads validated by MIME type allowlist and magic-byte inspection

### Rate Limiting
- 100 requests/15min per IP on all `/api/` routes
- 20 uploads/hour per IP on the image upload endpoint

---

## Frontend Resilience

### Error Boundaries
React `ErrorBoundary` class components wrap each protected route. `ChatInterface` has an inner boundary so chat crashes are isolated.

### Offline Detection
`useOnlineStatus` hook at the app root listens to `window online/offline` events and shows toast notifications.

### Socket Reconnection
`reconnectionAttempts: Infinity`, exponential backoff to 30 seconds, `randomizationFactor: 0.5` to avoid thundering herd.

### API Retry
Axios interceptor retries on network errors or 5xx responses (up to 3 times, exponential backoff). 4xx errors are not retried.

### State Persistence
Active delivery ID is persisted in `sessionStorage`. On page refresh, context is restored immediately before the real-time subscription fires.

---

## CI/CD Pipeline

GitHub Actions (`.github/workflows/ci.yml`) runs on every push and pull request to `main`:

1. **backend-test**: install, audit, test
2. **frontend-test**: install, audit, test
3. **frontend-build** (depends on frontend-test): production build verification

Merges to `main` require all three jobs to pass.

---

## Environment Variables

### Backend
```
PORT=5000
NODE_ENV=development
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service role key - never expose publicly>
SUPABASE_ANON_KEY=<anon/public key>
CORS_ORIGIN=https://your-frontend-domain.vercel.app
MAX_DELIVERY_RADIUS_KM=10
LOG_LEVEL=info
```

### Frontend
```
REACT_APP_BACKEND_URL=https://your-backend.vercel.app
REACT_APP_SUPABASE_URL=https://xxxxx.supabase.co
REACT_APP_SUPABASE_ANON_KEY=<anon/public key>
REACT_APP_MAP_DEFAULT_LAT=28.6139
REACT_APP_MAP_DEFAULT_LNG=77.2090
REACT_APP_MAP_DEFAULT_ZOOM=13
```
