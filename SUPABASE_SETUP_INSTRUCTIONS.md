# Quick Supabase Setup Instructions

## 1. Create Supabase Account (2 minutes)

1. Go to https://supabase.com
2. Click "Start your project" → Sign up (free)
3. Click "New Project"
4. Fill in:
   - **Name**: Happy Delivery
   - **Database Password**: Create a strong password (SAVE IT!)
   - **Region**: Choose closest to you
5. Wait 2-3 minutes for setup

## 2. Get Your Credentials (1 minute)

1. In Supabase dashboard → **Settings** → **API**
2. Copy these 3 values:
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon public key** (long string starting with `eyJ...`)
   - **service_role key** (long string starting with `eyJ...`) - **KEEP SECRET!**

## 3. Set Up Database (2 minutes)

1. In Supabase dashboard → **SQL Editor**
2. Click **New Query**
3. Open `database/schema.sql` from this project
4. Copy ALL the SQL code
5. Paste into Supabase SQL Editor
6. Click **Run** (or Ctrl+Enter)
7. Verify: Go to **Table Editor** - you should see 6 tables

## 4. Set Environment Variables

### Local Development

**Frontend** (`frontend/.env`):
```env
REACT_APP_SUPABASE_URL=https://xxxxx.supabase.co
REACT_APP_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
REACT_APP_BACKEND_URL=http://localhost:5000
```

**Backend** (`backend/.env`):
```env
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
PORT=5000
```

### Vercel Deployment

**Frontend Project**:
1. Vercel Dashboard → Your Frontend Project → Settings → Environment Variables
2. Add:
   - `REACT_APP_SUPABASE_URL`
   - `REACT_APP_SUPABASE_ANON_KEY`
   - `REACT_APP_BACKEND_URL` (your backend Vercel URL)

**Backend Project**:
1. Vercel Dashboard → Your Backend Project → Settings → Environment Variables
2. Add:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`

## 5. Install Dependencies

```bash
# Frontend
cd frontend
npm install

# Backend
cd backend
npm install
```

## 6. Test Locally

```bash
# Terminal 1 - Backend
cd backend
npm start

# Terminal 2 - Frontend
cd frontend
npm start
```

Open http://localhost:3000 and test signup/login!

## 7. Deploy to Vercel

After setting environment variables in Vercel:
1. Push code to GitHub
2. Vercel auto-deploys
3. Test live site

## Done! 🎉

Your app is now using Supabase instead of Firebase!

## Troubleshooting

**"Missing Supabase environment variables"**
- Check `.env` files exist and have correct values
- Restart dev server after adding env vars

**"Row Level Security policy violation"**
- Make sure you're logged in
- Check SQL schema was run correctly

**"Cannot connect to Supabase"**
- Verify Project URL is correct
- Check internet connection
- Ensure project is not paused

