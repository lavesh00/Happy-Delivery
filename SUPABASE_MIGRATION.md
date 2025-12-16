# Supabase Migration Guide

This guide will help you migrate from Firebase to Supabase for the Happy Delivery platform.

## Step 1: Create Supabase Account and Project

1. Go to https://supabase.com
2. Sign up for a free account (GitHub, Google, or email)
3. Click "New Project"
4. Fill in:
   - **Name**: Happy Delivery
   - **Database Password**: Create a strong password (save it!)
   - **Region**: Choose closest to you
5. Wait 2-3 minutes for project setup

## Step 2: Get Your Supabase Credentials

1. In your Supabase project dashboard, go to **Settings** → **API**
2. Copy these values:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **anon/public key** (starts with `eyJ...`)
   - **service_role key** (starts with `eyJ...`) - **KEEP THIS SECRET!**

## Step 3: Set Up Database Schema

1. In Supabase dashboard, go to **SQL Editor**
2. Click **New Query**
3. Copy and paste the entire contents of `database/schema.sql`
4. Click **Run** (or press Ctrl+Enter)
5. Verify tables were created: Go to **Table Editor** - you should see:
   - users
   - deliveries
   - chats
   - messages
   - notifications
   - rewards

## Step 4: Configure Environment Variables

### Frontend (.env file in `frontend/` folder)

Create or update `frontend/.env`:

```env
REACT_APP_SUPABASE_URL=https://xxxxx.supabase.co
REACT_APP_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
REACT_APP_BACKEND_URL=http://localhost:5000
```

### Backend (.env file in `backend/` folder)

Create or update `backend/.env`:

```env
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
PORT=5000
NODE_ENV=development
```

### Vercel Environment Variables

For **Frontend Project** on Vercel:
1. Go to your frontend project → **Settings** → **Environment Variables**
2. Add:
   - `REACT_APP_SUPABASE_URL`
   - `REACT_APP_SUPABASE_ANON_KEY`
   - `REACT_APP_BACKEND_URL` (your backend Vercel URL)

For **Backend Project** on Vercel:
1. Go to your backend project → **Settings** → **Environment Variables**
2. Add:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`

## Step 5: Install Dependencies

### Frontend
```bash
cd frontend
npm install
```

### Backend
```bash
cd backend
npm install
```

## Step 6: Test Locally

1. Start backend: `cd backend && npm start`
2. Start frontend: `cd frontend && npm start`
3. Test signup/login - should work with Supabase now!

## Step 7: Deploy to Vercel

After setting environment variables in Vercel:
1. Push code to GitHub
2. Vercel will auto-deploy
3. Test the live site

## Important Notes

- **Row Level Security (RLS)**: Supabase uses RLS for security. The schema includes policies that allow users to only access their own data.
- **Real-time**: Supabase real-time works differently than Firestore. We use subscriptions instead of `onSnapshot`.
- **Storage**: We're using Cloudinary for images (free tier), not Supabase Storage, to avoid quota issues.
- **Authentication**: Supabase Auth handles sessions automatically - no need to manually manage tokens.

## Troubleshooting

### "Missing Supabase environment variables"
- Check that `.env` files exist and have correct values
- Restart your dev server after adding env vars

### "Row Level Security policy violation"
- Make sure you're authenticated
- Check that RLS policies in `schema.sql` were created correctly

### "Cannot connect to Supabase"
- Verify your Project URL is correct
- Check your internet connection
- Ensure Supabase project is active (not paused)

## Migration Complete!

Once everything is working, you can:
- Remove Firebase dependencies (optional cleanup)
- Remove `firebase-adminsdk.json` file
- Update documentation

