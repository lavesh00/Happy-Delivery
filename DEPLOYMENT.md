# Happy Delivery - Vercel Deployment Guide

This guide will help you deploy the Happy Delivery platform to Vercel (both frontend and backend).

## Prerequisites

1. A Vercel account (sign up at https://vercel.com)
2. Vercel CLI installed globally: `npm install -g vercel`
3. Firebase project set up with all credentials ready
4. Git repository pushed to GitHub

## Step 1: Deploy Backend API

### 1.1 Navigate to Backend Directory
```bash
cd backend
```

### 1.2 Login to Vercel (if not already logged in)
```bash
vercel login
```

### 1.3 Deploy Backend
```bash
vercel
```

Follow the prompts:
- Set up and deploy? **Y**
- Which scope? Select your account
- Link to existing project? **N**
- Project name? **happy-delivery-backend** (or your preferred name)
- In which directory is your code located? **.**
- Want to override the settings? **N**

### 1.4 Add Environment Variables to Backend

Go to your Vercel dashboard:
1. Select the **happy-delivery-backend** project
2. Go to **Settings** > **Environment Variables**
3. Add the following variables:

```
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY=your-private-key (entire key including -----BEGIN PRIVATE KEY----- and -----END PRIVATE KEY-----)
FIREBASE_CLIENT_EMAIL=your-service-account-email
PORT=5000
```

**Important:** For `FIREBASE_PRIVATE_KEY`, make sure to:
- Copy the entire private key from your Firebase service account JSON
- Include the `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----` parts
- Vercel will handle the newlines automatically

### 1.5 Redeploy Backend
After adding environment variables:
```bash
vercel --prod
```

### 1.6 Note Your Backend URL
Copy the production URL (e.g., `https://happy-delivery-backend.vercel.app`)

---

## Step 2: Deploy Frontend

### 2.1 Navigate to Frontend Directory
```bash
cd ../frontend
```

### 2.2 Create Production Environment File
Create a `.env.production` file in the frontend directory:

```env
REACT_APP_BACKEND_URL=https://your-backend-url.vercel.app
REACT_APP_FIREBASE_API_KEY=your-firebase-api-key
REACT_APP_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your-project-id
REACT_APP_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
REACT_APP_FIREBASE_APP_ID=your-app-id
REACT_APP_MAP_DEFAULT_LAT=28.6139
REACT_APP_MAP_DEFAULT_LNG=77.2090
```

Replace all values with your actual Firebase configuration and the backend URL from Step 1.6.

### 2.3 Deploy Frontend
```bash
vercel
```

Follow the prompts:
- Set up and deploy? **Y**
- Which scope? Select your account
- Link to existing project? **N**
- Project name? **happy-delivery-frontend** (or your preferred name)
- In which directory is your code located? **.**
- Want to override the settings? **N**

### 2.4 Add Environment Variables to Frontend

Go to your Vercel dashboard:
1. Select the **happy-delivery-frontend** project
2. Go to **Settings** > **Environment Variables**
3. Add all the variables from your `.env.production` file

### 2.5 Deploy to Production
```bash
vercel --prod
```

### 2.6 Note Your Frontend URL
Copy the production URL (e.g., `https://happy-delivery.vercel.app`)

---

## Step 3: Configure Firebase for Production

### 3.1 Add Authorized Domain
1. Go to Firebase Console > Authentication > Settings > Authorized domains
2. Add your Vercel frontend domain (e.g., `happy-delivery.vercel.app`)

### 3.2 Update CORS Settings
Your backend is already configured with CORS, but verify the `CORS_ORIGIN` matches your frontend URL.

---

## Step 4: Update Backend URL in Frontend

If your backend URL changes:

1. Update the environment variable in Vercel dashboard:
   - Go to Frontend project > Settings > Environment Variables
   - Update `REACT_APP_BACKEND_URL` to your new backend URL

2. Redeploy frontend:
```bash
cd frontend
vercel --prod
```

---

## Step 5: Testing Your Deployment

1. Visit your frontend URL
2. Test the following flows:
   - Sign up / Login
   - Create a delivery request
   - Accept a delivery (Delivery Partner page)
   - Track delivery (Sender page)
   - View Rewards and Profile

---

## Troubleshooting

### Issue: "Firebase Admin not initialized"
**Solution:** Check that all Firebase environment variables are correctly set in Vercel dashboard, especially `FIREBASE_PRIVATE_KEY`.

### Issue: "Network Error" when creating requests
**Solution:** Verify that `REACT_APP_BACKEND_URL` is correctly set and the backend is deployed.

### Issue: "CORS Error"
**Solution:** Check that your frontend domain is in the CORS allowed origins in `backend/server.js`.

### Issue: Map not loading
**Solution:** Verify that Leaflet CSS is being loaded. Check browser console for errors.

---

## Continuous Deployment

Once set up, any push to your GitHub repository can trigger automatic deployments:

1. Go to Vercel Dashboard > Project Settings > Git
2. Connect your GitHub repository
3. Select the branch to deploy (main/master)
4. Vercel will automatically deploy on every push

---

## Managing Deployments

### View Logs
```bash
vercel logs [deployment-url]
```

### List Deployments
```bash
vercel list
```

### Rollback to Previous Deployment
Go to Vercel Dashboard > Project > Deployments > Click on a previous deployment > Promote to Production

---

## Cost Considerations

Vercel offers a free tier that includes:
- Unlimited deployments
- 100GB bandwidth per month
- Serverless function execution

This should be sufficient for testing and small-scale usage as a student project.

---

## Support

For issues specific to:
- **Vercel deployment:** https://vercel.com/docs
- **Firebase setup:** https://firebase.google.com/docs
- **Happy Delivery app:** Check GitHub Issues or contact the development team

---

## Quick Commands Reference

```bash
# Deploy to preview
vercel

# Deploy to production
vercel --prod

# Check deployment status
vercel inspect [deployment-url]

# View environment variables
vercel env ls

# Add environment variable
vercel env add [variable-name]

# Remove deployment
vercel remove [deployment-name]
```

---

**Note:** Remember to keep your Firebase credentials secure and never commit them to Git!

