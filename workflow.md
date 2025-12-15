# Happy Delivery - User Workflows & API Documentation

## User Journeys

### Sender (Finder) Journey

1. **Home Page - Unauthenticated**
   - User visits home page
   - Sees navigation with: Rewards, Profile, Ready, Find Partner, Get Started
   - Sees map and two buttons: "Accept Delivery" and "Find Delivery Partner"
   - If user clicks any feature → redirected to Login/Signup

2. **Authentication**
   - User fills signup form: Full Name, Phone, Email, Password
   - Account created, user logged in
   - "Get Started" button disappears from navigation

3. **Create Delivery Request**
   - User clicks "Find Delivery Partner" button or navigation link
   - Scrolls to "Find the Best Delivery-Partner" section
   - Fills form:
     - Item Name
     - Phone Number
     - Delivery Amount (how much they will pay)
     - Time Limit (deadline for delivery)
   - Selects source location on map
   - Selects destination location on map
   - Clicks "Find Delivery Partner" button
   - Redirected to Sender page

4. **Waiting for Acceptance**
   - Sender page shows map
   - Status: "Waiting for delivery partner"
   - "Cancel Request" button available
   - Notifications sent to nearby available delivery partners

5. **Request Accepted**
   - Notification: "Your delivery request has been accepted"
   - "Cancel Request" button becomes "Cancel Delivery"
   - Chat interface unlocks
   - System message in chat shows initial delivery amount
   - Map shows delivery partner's live location

6. **Item Verification**
   - Delivery partner reaches source location
   - Partner uploads photo of item
   - Sender sees photo with "Accept" and "Reject" options
   - If accepted: Delivery starts
   - If rejected: Process to handle incorrect item

7. **Delivery in Progress**
   - Status: "Delivery in progress"
   - Real-time location tracking of partner on map
   - Chat available for communication
   - Payment negotiation possible in chat
   - "Cancel Delivery" becomes "Emergency Cancel"

8. **Delivery Completion**
   - Partner marks delivery as complete, uploads proof photo
   - Sender sees delivery proof photo
   - Two options: "Confirm Received" or "Item Not Received"
   - If "Confirm Received":
     - Rating popup: 1-5 stars + optional feedback
     - Submit rating
     - Completion screen with delivery summary
     - Payment reminder (agreed amount)
     - Chat remains accessible for 24 hours
     - "Return to Home" button

9. **Dispute Handling**
   - If "Item Not Received" clicked:
     - Confirmation popup
     - Delivery status: "Disputed"
     - Yellow banner: "Delivery Disputed - Resolve via chat"
     - Chat stays locked open
     - Both parties can click "Mark as Resolved"
     - Both must confirm before closure

### Delivery Partner Journey

1. **Home Page - Unauthenticated**
   - Same as sender journey initially
   - Must login/signup to access features

2. **Enter Ready Mode**
   - User clicks "Accept Delivery" or "Ready" in navigation
   - Redirected to Delivery Partner page
   - Status set to "available"

3. **Find Deliveries**
   - Delivery Partner page shows map
   - "Find the Delivery" button
   - When clicked OR when user is free:
     - Nearby delivery requests appear as pins on map
     - Each pin shows: distance, payment amount, time limit
   - Click pin to see full details:
     - Item name
     - Source and destination addresses
     - Payment offered
     - Time limit
     - "Accept" button

4. **Receive Notification**
   - When sender creates request nearby
   - If partner is free/available
   - Notification shows delivery details
   - Can accept directly from notification

5. **Accept Delivery**
   - Partner clicks "Accept" button
   - Notification sent to sender
   - Chat interface unlocks below map
   - "Cancel Delivery" button appears
   - Source location displayed
   - Navigation guidance to source

6. **At Source Location**
   - Partner arrives at pickup location
   - "Upload Photo" button appears
   - Takes photo of item
   - Clicks "Verify" button
   - Photo sent to sender for confirmation
   - Waits for sender verification

7. **Item Verified - Proceed to Delivery**
   - Sender confirms item is correct
   - Destination location becomes active
   - Navigation guidance to destination
   - "Cancel Delivery" becomes "Emergency Cancel"
   - Real-time location shared with sender

8. **At Destination**
   - Partner arrives at destination
   - "Mark as Delivered" button appears
   - Takes proof photo (item delivered / with receiver)
   - Clicks "Confirm Delivery"
   - Photo sent to sender

9. **Completion**
   - Sender confirms receipt
   - Both see completion screen
   - Delivery summary displayed
   - Payment reminder (agreed amount)
   - Partner earns reward points
   - Chat accessible for 24 hours
   - "Return to Home" button

### Cancellation Workflows

#### Before Acceptance (Sender only)
1. Sender on sender page
2. Clicks "Cancel Request" button
3. Popup: "Are you sure you want to cancel this delivery request?"
4. Options: "Yes, Cancel" or "Go Back"
5. If confirmed:
   - Request removed from all partner maps
   - Sender returned to home screen
   - Notification: "Your delivery request has been cancelled"

#### After Acceptance - Before Verification (Both can cancel)

**Sender Cancellation:**
1. "Cancel Delivery" button visible
2. Popup: "Delivery partner is on the way. Cancel anyway? You may need to negotiate cancellation charges in chat."
3. Options: "Yes, Cancel" or "Go Back"
4. If confirmed:
   - Delivery cancelled
   - Partner notified: "Sender has cancelled the delivery. Please contact them via chat if needed."
   - Both return to home screens
   - Chat remains accessible for 10 minutes

**Partner Cancellation:**
1. "Cancel Delivery" button below chat
2. Popup: "Are you sure you want to cancel this delivery?"
3. Options: "Yes, Cancel" or "Go Back"
4. If confirmed:
   - Delivery cancelled
   - Sender notified: "Delivery partner has cancelled. Your request is now available for other partners."
   - Partner returns to delivery partner page
   - Sender stays on sender page
   - Request reappears on nearby partners' maps

#### After Verification - During Delivery (Emergency Cancel)

**Sender Emergency Cancel:**
1. "Emergency Cancel" button visible
2. Popup: "Item verification is complete. Emergency cancellation may cause disputes. Waiting for the delivery-partner to confirm"
3. Partner receives notification with OK button
4. If partner presses OK:
   - Delivery cancelled
   - Partner notified: "EMERGENCY: Sender has cancelled delivery. Please return item to source. Discuss in chat."
   - Chat locked open for discussion

**Partner Emergency Cancel:**
1. "Emergency Cancel" button visible
2. Same warning popup
3. Sender receives notification
4. If confirmed:
   - Delivery cancelled
   - Sender notified: "EMERGENCY: Delivery partner has cancelled. Please discuss in chat for item return."
   - Partner must return item to source
   - Partner generates return verification request
   - Sender verifies return
   - Connection closed, payment becomes zero

### Timeout Mechanisms

#### Unaccepted Requests
- **Timeout**: 30 minutes (configurable)
- **Trigger**: No delivery partner accepts request
- **Action**:
  - Sender notification: "No delivery partners available. Would you like to increase delivery amount or try again later?"
  - Options:
    - "Increase Amount" → reopens form with previous details, can modify amount
    - "Cancel Request" → request cancelled, return to home

#### Accepted but Not Started
- **Timeout**: 20 minutes (configurable)
- **Trigger**: Partner accepts but doesn't reach source
- **Action**:
  - Sender notification: "Delivery partner hasn't started yet. Would you like to contact them or cancel?"
  - Partner notification: "Please start heading to pickup location or cancel if unavailable"

### Delivery Status Flow

```
pending → accepted → verified → in_transit → delivered → completed
                                                       ↓
                                                   disputed
```

**Status Descriptions:**
- **pending**: Request created, waiting for partner
- **accepted**: Partner has accepted, heading to source
- **verified**: Item photo confirmed, heading to destination
- **in_transit**: On the way to destination
- **delivered**: Partner marked as delivered, waiting for confirmation
- **completed**: Successfully completed
- **cancelled**: Cancelled by either party
- **disputed**: Sender claims item not received

### Status Bar Colors (Yellow Palette)

All status indicators use shades from yellow color palette:
- Waiting for delivery partner: Light yellow
- Partner on the way to pickup: Medium yellow
- Awaiting item verification: Yellow-orange
- Delivery in progress: Bright yellow
- Requires attention: Dark yellow
- Completed: Yellow-green tint

### Payment Chat Negotiation

1. **Chat Unlocks** (after acceptance)
   - System message appears (grey):
     "Payment for this delivery: Rs. [amount set by sender]. This is the initial amount. You can discuss and negotiate directly. The platform does not handle payments - settle directly after delivery."

2. **Free Chat**
   - Both parties can chat freely
   - Negotiate payment amount
   - Discuss delivery details

3. **Pin Amount Feature**
   - Either party types agreed amount
   - Clicks "Pin Amount" button
   - Message highlighted: "Agreed amount: Rs. [X] - pinned by [username]"
   - Other party sees "Confirm" or "Change" buttons

4. **Amount Confirmed**
   - Shows as: "Final agreed amount: Rs. [X]" (in green/yellow-green)
   - This amount shown on completion screen

5. **Chat Expiration**
   - After cancellation: 10 minutes accessibility
   - After completion: 24 hours accessibility

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create new user account
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user info

### Users
- `GET /api/users/:id` - Get user profile
- `PUT /api/users/:id` - Update user profile
- `PUT /api/users/:id/location` - Update user location
- `PUT /api/users/:id/availability` - Toggle availability status

### Deliveries
- `POST /api/deliveries` - Create delivery request
- `GET /api/deliveries/:id` - Get delivery details
- `GET /api/deliveries/nearby` - Get nearby delivery requests
- `PUT /api/deliveries/:id/accept` - Accept delivery request
- `PUT /api/deliveries/:id/cancel` - Cancel delivery
- `GET /api/deliveries/user/:userId` - Get user's deliveries

### Verification
- `POST /api/verification/item` - Upload item photo
- `PUT /api/verification/item/:deliveryId/confirm` - Confirm item photo
- `POST /api/verification/delivery` - Upload delivery proof photo
- `PUT /api/verification/delivery/:deliveryId/confirm` - Confirm delivery

### Completion
- `POST /api/completion/:deliveryId` - Mark delivery as complete
- `POST /api/completion/:deliveryId/rating` - Submit rating
- `POST /api/completion/:deliveryId/dispute` - Report dispute
- `PUT /api/completion/:deliveryId/resolve` - Resolve dispute

### Chat
- `GET /api/chat/:deliveryId` - Get chat messages
- `POST /api/chat/:deliveryId/pin-amount` - Pin payment amount
- `PUT /api/chat/:deliveryId/confirm-amount` - Confirm pinned amount

### Notifications
- `GET /api/notifications/:userId` - Get user notifications
- `PUT /api/notifications/:id/read` - Mark notification as read
- `POST /api/notifications/token` - Store FCM token

### Rewards
- `GET /api/rewards/:userId` - Get user reward points
- `GET /api/rewards/available` - Get available rewards

## Socket.io Events

### Client → Server
- `location-update` - Send current location
- `join-delivery` - Join delivery room
- `send-message` - Send chat message
- `typing` - User is typing

### Server → Client
- `delivery-created` - New delivery request nearby
- `delivery-accepted` - Delivery request accepted
- `delivery-cancelled` - Delivery cancelled
- `location-updated` - Partner location updated
- `message-received` - New chat message
- `notification` - New notification
- `status-changed` - Delivery status changed

## Database Queries (Firestore)

### Find Nearby Deliveries
```javascript
// Get deliveries within radius
const deliveries = await db.collection('deliveries')
  .where('status', '==', 'pending')
  .get();

// Filter by distance on server
const nearby = deliveries.filter(delivery => {
  const distance = calculateDistance(
    userLocation,
    delivery.sourceLocation
  );
  return distance <= MAX_RADIUS;
});
```

### Get Active Delivery
```javascript
const delivery = await db.collection('deliveries')
  .where('senderId', '==', userId)
  .where('status', 'in', ['accepted', 'verified', 'in_transit'])
  .limit(1)
  .get();
```

### Update User Location
```javascript
await db.collection('users')
  .doc(userId)
  .update({
    currentLocation: { lat, lng },
    updatedAt: FieldValue.serverTimestamp()
  });
```

## Feature Checklist

- [ ] User authentication (signup/login)
- [ ] Home page with map
- [ ] Delivery request form with location picker
- [ ] Sender page with status tracking
- [ ] Delivery partner page with nearby orders
- [ ] Real-time location tracking
- [ ] Item verification (photo upload)
- [ ] Delivery proof (photo upload)
- [ ] Real-time chat
- [ ] Payment negotiation (pin amount)
- [ ] Cancellation (before acceptance)
- [ ] Cancellation (after acceptance)
- [ ] Emergency cancellation (during delivery)
- [ ] Timeout mechanisms
- [ ] Rating & feedback
- [ ] Dispute resolution
- [ ] Rewards system
- [ ] User profile
- [ ] Notifications (in-app & push)
- [ ] Responsive design

## Development Notes

### Geolocation Accuracy
- Use high accuracy mode for delivery partners
- Update location every 10 seconds during active delivery
- Use standard accuracy for senders

### Image Compression
- Compress images client-side before upload
- Max size: 2MB
- Format: JPEG
- Quality: 80%

### Notification Strategy
- In-app notifications: real-time via Socket.io
- Push notifications: Firebase Cloud Messaging
- Store all notifications in database for history

### Map Performance
- Lazy load map tiles
- Cluster markers when many deliveries
- Update partner location every 10 seconds
- Use debouncing for map interactions

### Security
- Validate all inputs server-side
- Sanitize user-generated content
- Rate limit API endpoints
- Verify Firebase tokens on backend
- Use HTTPS in production

