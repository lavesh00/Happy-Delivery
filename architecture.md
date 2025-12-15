# Happy Delivery - System Architecture

## System Overview

Happy Delivery is a peer-to-peer delivery platform built with a modern web architecture using React for the frontend, Node.js/Express for the backend, and Firebase for cloud services.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                         Client Layer                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │   React App  │  │  Socket.io   │  │   Leaflet.js     │  │
│  │   (Browser)  │  │   Client     │  │  (OpenStreetMap) │  │
│  └──────────────┘  └──────────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ HTTPS / WebSocket
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                         Server Layer                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │   Express    │  │  Socket.io   │  │  Firebase Admin  │  │
│  │   REST API   │  │   Server     │  │      SDK         │  │
│  └──────────────┘  └──────────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                      Firebase Services                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │  Firestore   │  │    Auth      │  │    Storage       │  │
│  │  (Database)  │  │              │  │    (Images)      │  │
│  └──────────────┘  └──────────────┘  └──────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │         Firebase Cloud Messaging (FCM)               │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Technology Stack

### Frontend Technologies
- **React.js** (v18+): UI library
- **React Router** (v6): Client-side routing
- **Context API**: State management
- **Tailwind CSS**: Utility-first CSS framework
- **Leaflet.js**: Interactive maps
- **Socket.io-client**: Real-time communication
- **Axios**: HTTP client

### Backend Technologies
- **Node.js** (v16+): Runtime environment
- **Express.js**: Web framework
- **Socket.io**: WebSocket server
- **Multer**: File upload middleware
- **Firebase Admin SDK**: Backend Firebase integration
- **Cors**: Cross-origin resource sharing

### Cloud Services (All Free Tier)
- **Firebase Firestore**: NoSQL database
- **Firebase Authentication**: User management
- **Firebase Storage**: File storage
- **Firebase Cloud Messaging**: Push notifications
- **OpenStreetMap**: Map tiles
- **Nominatim**: Geocoding service

### Deployment
- **Vercel**: Frontend hosting
- **Render.com**: Backend hosting
- **GitHub**: Version control

## Database Schema (Firestore)

### Collections Structure

#### users
```javascript
{
  uid: string,                    // Firebase Auth UID
  fullName: string,               // User's full name
  phone: string,                  // Phone number
  email: string,                  // Email address
  currentLocation: {              // Last known location
    lat: number,
    lng: number
  },
  isAvailable: boolean,           // Available for deliveries
  activeDeliveryId: string|null,  // Current delivery as partner
  activeSenderId: string|null,    // Current delivery as sender
  rewardPoints: number,           // Accumulated reward points
  totalDeliveries: number,        // Completed as partner
  totalRequests: number,          // Completed as sender
  rating: number,                 // Average rating
  createdAt: timestamp,
  updatedAt: timestamp
}
```

**Indexes:**
- `uid` (primary)
- `isAvailable` + `currentLocation` (compound - for nearby matching)

#### deliveries
```javascript
{
  id: string,                     // Unique delivery ID
  senderId: string,               // User who created request
  senderName: string,             // For display
  senderPhone: string,            // Contact info
  
  deliveryPartnerId: string|null, // Assigned partner
  partnerName: string|null,
  partnerPhone: string|null,
  
  itemName: string,               // Item description
  
  sourceLocation: {               // Pickup location
    lat: number,
    lng: number,
    address: string
  },
  
  destinationLocation: {          // Delivery location
    lat: number,
    lng: number,
    address: string
  },
  
  distance: number,               // Calculated distance (km)
  
  deliveryAmount: number,         // Initial amount set by sender
  agreedAmount: number|null,      // Negotiated amount
  
  timeLimit: string,              // Expected delivery time
  
  status: string,                 // Current status
  // pending | accepted | verified | in_transit | delivered | completed | cancelled | disputed
  
  itemPhotoUrl: string|null,      // Photo at pickup
  deliveryPhotoUrl: string|null,  // Photo at delivery
  
  rating: number|null,            // 1-5 stars
  feedback: string|null,          // Text feedback
  
  cancellationReason: string|null,
  cancelledBy: string|null,
  
  createdAt: timestamp,
  acceptedAt: timestamp|null,
  verifiedAt: timestamp|null,
  deliveredAt: timestamp|null,
  completedAt: timestamp|null,
  cancelledAt: timestamp|null
}
```

**Indexes:**
- `id` (primary)
- `senderId` + `status` (compound)
- `deliveryPartnerId` + `status` (compound)
- `status` + `createdAt` (compound - for nearby pending)

#### chats
```javascript
{
  id: string,                     // Chat ID
  deliveryId: string,             // Associated delivery
  senderId: string,               // Sender user ID
  deliveryPartnerId: string,      // Partner user ID
  
  messages: [                     // Array of messages
    {
      id: string,
      senderId: string,
      senderName: string,
      text: string,
      timestamp: timestamp,
      type: 'user' | 'system'
    }
  ],
  
  pinnedAmount: number|null,      // Agreed payment amount
  pinnedBy: string|null,
  pinnedAt: timestamp|null,
  amountConfirmed: boolean,
  
  expiresAt: timestamp|null,      // Auto-delete time
  
  createdAt: timestamp,
  lastMessageAt: timestamp
}
```

**Indexes:**
- `id` (primary)
- `deliveryId` (unique)

#### notifications
```javascript
{
  id: string,                     // Notification ID
  userId: string,                 // Recipient user ID
  deliveryId: string|null,        // Related delivery
  
  type: string,                   // Notification type
  // delivery_request | delivery_accepted | delivery_cancelled |
  // delivery_verified | delivery_completed | message | timeout
  
  title: string,                  // Notification title
  message: string,                // Notification body
  
  read: boolean,                  // Read status
  
  data: object,                   // Additional data
  
  createdAt: timestamp
}
```

**Indexes:**
- `id` (primary)
- `userId` + `createdAt` (compound)
- `userId` + `read` (compound)

#### fcmTokens
```javascript
{
  userId: string,                 // User ID
  token: string,                  // FCM device token
  device: string,                 // Device info
  createdAt: timestamp,
  lastUsedAt: timestamp
}
```

**Indexes:**
- `userId` (primary)

#### rewards
```javascript
{
  id: string,                     // Reward ID
  name: string,                   // Reward name
  description: string,            // Description
  pointsRequired: number,         // Points needed
  imageUrl: string,               // Reward image
  active: boolean,                // Available
  createdAt: timestamp
}
```

## Data Flow Diagrams

### Delivery Request Flow

```
Sender                    Backend                   Partner
  │                         │                         │
  ├─ Create Request ───────>│                         │
  │                         ├─ Save to Firestore     │
  │                         ├─ Find Nearby Partners  │
  │                         ├─ Send Notifications ──>│
  │                         │                         │
  │<─ Request Created ──────┤                         │
  │                         │                         │
  │                         │<─ Accept Request ───────┤
  │                         ├─ Update Status          │
  │                         ├─ Notify Sender ────────>│
  │                         ├─ Create Chat ───────────┤
  │<─ Request Accepted ─────┤                         │
  │                         │<─ Notify Partner ───────┤
```

### Real-Time Location Tracking

```
Partner                   Socket.io Server          Sender
  │                             │                      │
  ├─ Emit location-update ─────>│                      │
  │   { lat, lng }              ├─ Update Firestore   │
  │                             ├─ Emit to room ──────>│
  │                             │                      ├─ Update Map
  │                             │                      │
  (repeat every 10 seconds)
```

### Item Verification Flow

```
Partner                   Backend                   Sender
  │                         │                         │
  ├─ Upload Photo ─────────>│                         │
  │                         ├─ Save to Storage        │
  │                         ├─ Update Delivery        │
  │                         ├─ Notify Sender ────────>│
  │                         │                         │
  │                         │<─ Confirm/Reject ───────┤
  │                         ├─ Update Status          │
  │<─ Verification Result ──┤                         │
  │                         ├─ Notify Sender ────────>│
```

## Security Architecture

### Authentication Flow

1. **User Signup/Login**
   - Frontend collects credentials
   - Firebase Auth creates/authenticates user
   - Returns ID token to frontend
   - Frontend stores token in memory/localStorage

2. **API Authorization**
   - Frontend sends ID token in Authorization header
   - Backend verifies token with Firebase Admin SDK
   - Extracts user ID from token
   - Proceeds with request

3. **Socket.io Authentication**
   - Client sends token on connection
   - Server verifies token
   - Stores user ID with socket connection
   - All socket events tied to authenticated user

### Data Security

- **Input Validation**: All inputs validated on backend
- **SQL Injection**: N/A (NoSQL database)
- **XSS Protection**: Content sanitization
- **CSRF Protection**: Token-based auth
- **Rate Limiting**: Implemented on API routes
- **HTTPS**: Enforced in production
- **Environment Variables**: Sensitive data in .env

### Firestore Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Users can read/write own profile
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth.uid == userId;
    }
    
    // Deliveries accessible to sender and partner
    match /deliveries/{deliveryId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null;
      allow update: if request.auth.uid == resource.data.senderId
                    || request.auth.uid == resource.data.deliveryPartnerId;
    }
    
    // Chats accessible to participants
    match /chats/{chatId} {
      allow read, write: if request.auth != null
                         && (request.auth.uid == resource.data.senderId
                         || request.auth.uid == resource.data.deliveryPartnerId);
    }
    
    // Notifications readable by owner
    match /notifications/{notificationId} {
      allow read: if request.auth.uid == resource.data.userId;
      allow write: if false; // Only server writes
    }
    
    // Rewards readable by all authenticated users
    match /rewards/{rewardId} {
      allow read: if request.auth != null;
      allow write: if false; // Only admin
    }
  }
}
```

### Firebase Storage Security Rules

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    
    // Item photos
    match /items/{deliveryId}/{filename} {
      allow read: if request.auth != null;
      allow write: if request.auth != null
                   && request.resource.size < 2 * 1024 * 1024
                   && request.resource.contentType.matches('image/.*');
    }
    
    // Delivery proof photos
    match /deliveries/{deliveryId}/{filename} {
      allow read: if request.auth != null;
      allow write: if request.auth != null
                   && request.resource.size < 2 * 1024 * 1024
                   && request.resource.contentType.matches('image/.*');
    }
    
    // Profile pictures
    match /profiles/{userId}/{filename} {
      allow read: if request.auth != null;
      allow write: if request.auth.uid == userId
                   && request.resource.size < 2 * 1024 * 1024
                   && request.resource.contentType.matches('image/.*');
    }
  }
}
```

## API Architecture

### REST API Structure

```
backend/
├── server.js                 # Entry point
├── routes/
│   ├── auth.js              # Authentication routes
│   ├── users.js             # User management
│   ├── deliveries.js        # Delivery CRUD
│   ├── verification.js      # Photo verification
│   ├── completion.js        # Delivery completion
│   ├── chat.js              # Chat operations
│   ├── notifications.js     # Notification management
│   └── rewards.js           # Rewards system
├── controllers/
│   ├── authController.js
│   ├── userController.js
│   ├── deliveryController.js
│   ├── verificationController.js
│   ├── completionController.js
│   ├── chatController.js
│   └── rewardsController.js
├── services/
│   ├── matchingService.js   # Partner matching logic
│   ├── notificationService.js
│   ├── cancellationService.js
│   └── rewardService.js
├── middleware/
│   ├── auth.js              # Token verification
│   ├── errorHandler.js      # Error handling
│   └── rateLimit.js         # Rate limiting
├── socket/
│   ├── deliverySocket.js    # Delivery events
│   ├── chatSocket.js        # Chat events
│   └── locationSocket.js    # Location tracking
└── utils/
    ├── firebase.js          # Firebase initialization
    ├── distance.js          # Distance calculation
    └── imageProcessor.js    # Image compression
```

### Socket.io Room Strategy

**Rooms:**
- `user:{userId}` - Individual user room for notifications
- `delivery:{deliveryId}` - Delivery-specific room for sender + partner
- `partners:available` - All available delivery partners

**Events:**
- `join-delivery` - User joins delivery room
- `leave-delivery` - User leaves delivery room
- `location-update` - Partner sends location
- `message` - Chat message
- `typing` - Typing indicator
- `delivery-update` - Status change notification

## Frontend Architecture

### Component Structure

```
src/
├── App.jsx                   # Root component
├── index.jsx                 # Entry point
├── pages/
│   ├── Home.jsx             # Landing + request form
│   ├── Login.jsx            # Login page
│   ├── Signup.jsx           # Signup page
│   ├── DeliveryPartner.jsx  # Partner dashboard
│   ├── Sender.jsx           # Sender dashboard
│   ├── Rewards.jsx          # Rewards page
│   ├── Profile.jsx          # User profile
│   ├── GetStarted.jsx       # Onboarding
│   └── CompletionScreen.jsx # Delivery complete
├── components/
│   ├── Navigation.jsx       # Top navigation
│   ├── MapPicker.jsx        # Location selector
│   ├── DeliveryMap.jsx      # Delivery tracking map
│   ├── DeliveryRequestForm.jsx
│   ├── ImageUpload.jsx      # Photo capture
│   ├── VerificationPanel.jsx
│   ├── ChatInterface.jsx    # Real-time chat
│   ├── PaymentNegotiation.jsx
│   ├── StatusBar.jsx        # Delivery status
│   ├── CancellationModal.jsx
│   ├── RatingModal.jsx      # Rating UI
│   ├── DisputePanel.jsx     # Dispute handling
│   ├── Modal.jsx            # Generic modal
│   ├── Button.jsx           # Styled button
│   ├── Input.jsx            # Form input
│   └── NotificationCenter.jsx
├── contexts/
│   ├── AuthContext.jsx      # Auth state
│   ├── DeliveryContext.jsx  # Active delivery
│   └── SocketContext.jsx    # Socket connection
├── hooks/
│   ├── useAuth.js           # Auth hook
│   ├── useGeolocation.js    # Location tracking
│   ├── useSocket.js         # Socket hook
│   └── useNotifications.js  # Notification hook
├── utils/
│   ├── firebase.js          # Firebase config
│   ├── api.js               # API client
│   ├── socket.js            # Socket.io client
│   ├── geocoding.js         # Nominatim integration
│   └── distance.js          # Distance calculation
└── styles/
    └── globals.css          # Global styles
```

### State Management Strategy

**Context API Structure:**

1. **AuthContext**
   - Current user
   - Login/logout functions
   - Loading state

2. **DeliveryContext**
   - Active delivery
   - User role (sender/partner)
   - Delivery status

3. **SocketContext**
   - Socket connection
   - Connection status
   - Event emitters

**Local Component State:**
- Form inputs
- UI state (modals, dropdowns)
- Temporary data

## Scalability Considerations

### Current MVP Architecture
- Supports up to 1000 concurrent users
- Firestore free tier: 50K reads/day
- Storage: 5GB limit
- Real-time updates via Socket.io

### Future Scaling Options

1. **Database**
   - Upgrade to Firebase Blaze plan (pay-as-you-go)
   - Implement caching layer (Redis)
   - Optimize queries with proper indexing

2. **Backend**
   - Multiple backend instances on Render
   - Load balancing
   - Microservices architecture

3. **Real-time**
   - Socket.io Redis adapter for horizontal scaling
   - Message queue (Bull/RabbitMQ)

4. **CDN**
   - Cloudflare for static assets
   - Image optimization service

5. **Monitoring**
   - Firebase Performance Monitoring
   - Sentry for error tracking
   - Custom analytics dashboard

## Performance Optimizations

### Frontend
- Code splitting with React.lazy()
- Image lazy loading
- Debouncing map interactions
- Virtualization for long lists
- Service worker for PWA
- Compress images before upload

### Backend
- Response caching
- Database query optimization
- Connection pooling
- Gzip compression
- Rate limiting

### Real-time
- Socket.io rooms for targeted broadcasts
- Throttle location updates (10s intervals)
- Binary data for large payloads
- Acknowledge important events

## Monitoring & Logging

### Metrics to Track
- API response times
- Database read/write counts
- Socket connection count
- Active deliveries
- Error rates
- User session duration

### Logging Strategy
- Console logs in development
- Firebase Analytics in production
- Error logging to Firestore
- Critical errors to email/Slack

## Deployment Architecture

### Frontend (Vercel)
```
GitHub Push → Vercel Build → Deploy to CDN → Live
```

**Configuration (vercel.json):**
```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/" }],
  "env": {
    "REACT_APP_BACKEND_URL": "production-backend-url"
  }
}
```

### Backend (Render)
```
GitHub Push → Render Build → Deploy to Container → Live
```

**Configuration (render.yaml):**
```yaml
services:
  - type: web
    name: happy-delivery-backend
    env: node
    buildCommand: npm install
    startCommand: npm start
    envVars:
      - key: NODE_ENV
        value: production
```

## Disaster Recovery

### Backup Strategy
- Firestore automatic daily backups
- Firebase Storage versioning enabled
- Git repository backed up on GitHub
- Environment variables documented

### Recovery Procedures
1. Restore Firestore from backup
2. Restore Storage files if needed
3. Redeploy from GitHub
4. Update environment variables
5. Verify all services operational

## Testing Strategy

### Unit Tests
- Utility functions (distance calculation, etc.)
- API endpoint logic
- Component logic

### Integration Tests
- API endpoint flows
- Socket.io events
- Firebase integration

### End-to-End Tests
- Complete user journeys
- Critical paths (request → delivery → completion)
- Payment negotiation flow

### Manual Testing
- Cross-browser compatibility
- Mobile responsiveness
- Real device testing
- Performance testing

## Constraints & Limitations

### Free Tier Limits
- **Firestore**: 50K reads, 20K writes, 20K deletes per day
- **Storage**: 5GB total, 1GB/day downloads
- **FCM**: Unlimited messages
- **Render**: 750 hours/month (one instance)
- **Nominatim**: 1 request/second

### Workarounds
- Implement client-side caching
- Optimize database queries
- Compress images aggressively
- Debounce geocoding requests
- Keep backend instance alive with pings

## Future Enhancements

1. **Admin Dashboard**: Manage users, deliveries, disputes
2. **Analytics**: Detailed insights and reports
3. **Multi-language**: i18n support
4. **Payment Integration**: Stripe/PayPal for in-app payments
5. **Advanced Matching**: ML-based partner recommendations
6. **Route Optimization**: Optimal delivery paths
7. **Delivery History**: Complete history with filters
8. **Scheduled Deliveries**: Book deliveries in advance
9. **Multiple Items**: Batch deliveries
10. **Business Accounts**: Corporate delivery solutions

