# Happy Delivery

A peer-to-peer delivery platform where anyone can request delivery services or become a delivery partner.

## Overview

Happy Delivery is a SaaS platform that enables users to:
- Request delivery of items from one location to another
- Become delivery partners and earn by fulfilling delivery requests
- Track deliveries in real-time
- Communicate through in-app chat
- Negotiate payment directly

One user can be both a sender and a delivery partner - no need to switch accounts.

## Technology Stack

### Frontend
- React.js (JavaScript)
- React Router for navigation
- Context API for state management
- Tailwind CSS for styling
- Leaflet.js with OpenStreetMap for maps
- Socket.io-client for real-time updates

### Backend
- Node.js with Express.js
- Socket.io for real-time communication
- Multer for image uploads
- Firebase Admin SDK

### Database & Services
- Firebase Firestore (database)
- Firebase Authentication
- Firebase Storage (images)
- Firebase Cloud Messaging (notifications)

### Maps
- Leaflet.js with OpenStreetMap tiles (free)
- Nominatim API for geocoding

### Hosting
- Vercel (frontend and backend)

## Project Structure

```
Happy-Delivery/
├── frontend/              # React application
│   ├── public/
│   ├── src/
│   │   ├── components/   # Reusable components
│   │   ├── pages/        # Page components
│   │   ├── contexts/     # React contexts
│   │   ├── utils/        # Utility functions
│   │   └── App.jsx       # Main app component
│   └── package.json
├── backend/              # Express server
│   ├── routes/          # API routes
│   ├── controllers/     # Route controllers
│   ├── services/        # Business logic
│   ├── socket/          # Socket.io handlers
│   ├── middleware/      # Custom middleware
│   └── server.js        # Entry point
├── README.md
├── workflow.md
└── architecture.md
```

## Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Firebase account
- Git

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file with Firebase configuration:
```
REACT_APP_FIREBASE_API_KEY=your_api_key
REACT_APP_FIREBASE_AUTH_DOMAIN=your_auth_domain
REACT_APP_FIREBASE_PROJECT_ID=your_project_id
REACT_APP_FIREBASE_STORAGE_BUCKET=your_storage_bucket
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
REACT_APP_FIREBASE_APP_ID=your_app_id
REACT_APP_BACKEND_URL=http://localhost:5000
```

4. Start development server:
```bash
npm start
```

Frontend runs on `http://localhost:3000`

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file:
```
PORT=5000
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_PRIVATE_KEY=your_private_key
FIREBASE_CLIENT_EMAIL=your_client_email
```

4. Place Firebase service account JSON file in backend root

5. Start server:
```bash
npm start
```

Backend runs on `http://localhost:5000`

## Features

### Core Features
- User authentication (signup/login)
- Dual role system (sender & delivery partner)
- Real-time delivery request matching
- Interactive map with location selection
- Live location tracking
- Image verification (item pickup & delivery)
- Real-time chat between sender and partner
- Payment negotiation (peer-to-peer)
- Delivery status tracking
- Notifications

### Advanced Features
- Cancellation mechanisms (before/after acceptance)
- Emergency cancellation (during delivery)
- Timeout mechanisms (auto-cancellation)
- Dispute resolution
- Rating & feedback system
- Rewards program
- User profiles

## Development Workflow

1. Each new file must be committed separately
2. Follow Figma design strictly
3. Use only yellow color palette from design
4. No emoji characters anywhere
5. JavaScript only (no TypeScript)

## Deployment

### Frontend Deployment (Vercel)

1. Install Vercel CLI:
```bash
npm i -g vercel
```

2. Deploy:
```bash
cd frontend
vercel --prod
```

### Backend Deployment (Render)

1. Push code to GitHub
2. Connect Render to repository
3. Configure environment variables
4. Deploy

## Testing

### Manual Testing
- Test all user flows end-to-end
- Verify responsive design (mobile/tablet/desktop)
- Test real-time features (chat, tracking)
- Verify all cancellation scenarios
- Test notification delivery

## API Endpoints

See `workflow.md` for complete API documentation.

## System Architecture

See `architecture.md` for detailed system design and database schema.

## Deployment to Vercel

### Quick Deploy Steps:

1. **Install Vercel CLI:**
```bash
npm install -g vercel
vercel login
```

2. **Deploy Backend:**
```bash
cd backend
vercel --prod
```
Add environment variables in Vercel Dashboard:
- `FIREBASE_PROJECT_ID`
- `FIREBASE_PRIVATE_KEY`
- `FIREBASE_CLIENT_EMAIL`
- `PORT=5000`

3. **Deploy Frontend:**
```bash
cd frontend
vercel --prod
```
Add environment variables in Vercel Dashboard:
- `REACT_APP_BACKEND_URL` (your backend URL)
- All Firebase config variables

4. **Add Firebase Authorized Domain:**
Go to Firebase Console → Authentication → Settings → Authorized domains → Add your Vercel domain

## Production Status

✅ **Frontend**: Deployed on Vercel  
✅ **Backend**: Deployed on Vercel  
✅ **Database**: Firebase Firestore  
✅ **Storage**: Firebase Storage  
✅ **Auth**: Firebase Authentication  
✅ **Maps**: Leaflet + OpenStreetMap  
✅ **Real-time**: Polling (10s intervals to save Firebase quota)  

### Completed Features

✅ User Authentication (Login/Signup)  
✅ Dual Role System (Sender & Delivery Partner)  
✅ Delivery Request Creation  
✅ Nearby Delivery Matching  
✅ Active Delivery Tracking  
✅ Item Verification with Photos  
✅ Delivery Completion with Photos  
✅ Real-time Chat between Sender & Partner  
✅ Payment Negotiation in Chat  
✅ Cancellation Mechanisms  
✅ Rewards & Profile Pages  
✅ Responsive Design (Mobile/Tablet/Desktop)  

### Auto-Deployment Setup

Connect GitHub to Vercel for auto-deployment:
1. Import repository twice on Vercel
2. First: Root Directory = `frontend` (Frontend)
3. Second: Root Directory = `backend` (Backend)
4. Every push to `main` auto-deploys both!

## Contributing

This is a solo developer project built with AI assistance (Cursor).

## License

Proprietary - All rights reserved

## Contact

GitHub: https://github.com/lavesh00/Happy-Delivery  
Live Frontend: https://happy-delivery-frontend.vercel.app  
Live Backend: https://happy-delivery-backend.vercel.app

