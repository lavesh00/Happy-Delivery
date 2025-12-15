# Happy Delivery - Vercel Deployment Troubleshooting

## Current Status

Frontend: https://happy-delivery-frontend.vercel.app/
Backend: (Add your backend URL here after deployment)

---

## Common Issues and Solutions

### Issue 1: Blank Page / White Screen

**Symptoms:** Frontend loads but shows nothing, blank white screen

**Causes:**
1. Missing `vercel.json` for React Router
2. Environment variables not set
3. Build errors

**Solution:**
1. Verify `frontend/vercel.json` exists (now added)
2. Check Vercel Dashboard → Project → Settings → Environment Variables
3. Redeploy frontend:
```bash
cd frontend
vercel --prod
```

---

### Issue 2: "404 Not Found" on Page Refresh

**Symptoms:** App works on homepage but refreshing any other route gives 404

**Cause:** Missing SPA routing configuration

**Solution:**
The `frontend/vercel.json` now handles this. Redeploy:
```bash
cd frontend
vercel --prod
```

---

### Issue 3: Firebase Authentication Not Working

**Symptoms:** Cannot login/signup, console shows Firebase errors

**Causes:**
1. Missing Firebase environment variables
2. Unauthorized domain in Firebase console

**Solution:**

**Step 1:** Add ALL Firebase environment variables in Vercel Dashboard:
- `REACT_APP_FIREBASE_API_KEY`
- `REACT_APP_FIREBASE_AUTH_DOMAIN`
- `REACT_APP_FIREBASE_PROJECT_ID`
- `REACT_APP_FIREBASE_STORAGE_BUCKET`
- `REACT_APP_FIREBASE_MESSAGING_SENDER_ID`
- `REACT_APP_FIREBASE_APP_ID`

**Step 2:** Add Vercel domain to Firebase Console:
1. Go to https://console.firebase.google.com
2. Select your project
3. Go to Authentication → Settings → Authorized domains
4. Click "Add domain"
5. Add: `happy-delivery-frontend.vercel.app`
6. Click "Add"

---

### Issue 4: CORS Error / Cannot Connect to Backend

**Symptoms:** Console shows CORS errors, API calls fail

**Causes:**
1. Backend not deployed
2. Wrong backend URL in frontend
3. CORS not configured

**Solution:**

**Step 1:** Deploy Backend:
```bash
cd backend
vercel --prod
```

**Step 2:** Note your backend URL (e.g., `https://happy-delivery-backend.vercel.app`)

**Step 3:** Add backend URL to frontend environment variables:
- Go to Vercel Dashboard → happy-delivery-frontend → Settings → Environment Variables
- Update or add: `REACT_APP_BACKEND_URL` = `https://your-backend-url.vercel.app`

**Step 4:** Redeploy frontend:
```bash
cd frontend
vercel --prod
```

**Step 5:** Verify backend CORS (already fixed in latest commit):
- Backend now accepts requests from `https://happy-delivery-frontend.vercel.app`

---

### Issue 5: Backend "Firebase Admin Not Initialized"

**Symptoms:** Backend returns 500 errors, logs show Firebase not initialized

**Cause:** Missing Firebase Admin environment variables

**Solution:**

Add these to Vercel Dashboard → Backend Project → Environment Variables:

1. `FIREBASE_PROJECT_ID`
   - Value: Your Firebase project ID

2. `FIREBASE_PRIVATE_KEY`
   - Value: Your entire private key including:
   ```
   -----BEGIN PRIVATE KEY-----
   MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC...
   -----END PRIVATE KEY-----
   ```
   - **Important:** Copy the ENTIRE key with the BEGIN and END lines

3. `FIREBASE_CLIENT_EMAIL`
   - Value: Your service account email (e.g., `firebase-adminsdk-xxxxx@yourproject.iam.gserviceaccount.com`)

4. `PORT`
   - Value: `5000`

After adding, redeploy:
```bash
cd backend
vercel --prod
```

---

### Issue 6: Maps Not Loading

**Symptoms:** Map shows gray box or doesn't load

**Causes:**
1. Leaflet CSS not loading
2. OpenStreetMap tiles blocked
3. Missing environment variables

**Solution:**

1. Check browser console for errors
2. Verify Leaflet CSS is in `frontend/public/index.html` (already added)
3. Add default map coordinates (optional):
   - `REACT_APP_MAP_DEFAULT_LAT` = `28.6139`
   - `REACT_APP_MAP_DEFAULT_LNG` = `77.2090`
4. Redeploy frontend

---

### Issue 7: Build Failed / Deployment Failed

**Symptoms:** Vercel shows build error, deployment fails

**Causes:**
1. Missing dependencies
2. Build errors in code
3. Node version mismatch

**Solution:**

**Step 1:** Check build logs in Vercel Dashboard

**Step 2:** Test build locally:
```bash
cd frontend
npm run build
```

**Step 3:** If build fails, check for errors and fix them

**Step 4:** Common fixes:
- Update Node version in Vercel (Settings → General → Node Version → 18.x)
- Clear Vercel cache and redeploy
- Check for TypeScript errors (we're using JavaScript, so this shouldn't happen)

---

## Verification Checklist

After deploying, verify these work:

### Frontend Checklist
- [ ] Homepage loads (https://happy-delivery-frontend.vercel.app/)
- [ ] Login/Signup pages work
- [ ] Can navigate between pages
- [ ] Maps load on Find Delivery-Partner
- [ ] No console errors

### Backend Checklist
- [ ] Health check works (`https://your-backend-url.vercel.app/health`)
- [ ] API endpoint works (`https://your-backend-url.vercel.app/api`)
- [ ] No Firebase errors in logs

### Full Flow Test
- [ ] Can sign up new user
- [ ] Can login
- [ ] Can create delivery request
- [ ] Can see active deliveries on home
- [ ] Can navigate to Delivery Partner page
- [ ] Can see user location on map
- [ ] Can view Profile and Rewards

---

## Quick Fixes

### Force Redeploy Everything

If nothing works, try a clean redeploy:

```bash
# Backend
cd backend
vercel --force --prod

# Frontend  
cd ../frontend
vercel --force --prod
```

### Clear Vercel Cache

1. Go to Vercel Dashboard
2. Select project
3. Go to Settings → General
4. Scroll down to "Cache"
5. Click "Clear Cache"
6. Redeploy

### Check Logs

**Backend Logs:**
```bash
vercel logs https://your-backend-url.vercel.app --follow
```

**Frontend Build Logs:**
- Go to Vercel Dashboard → Project → Deployments → Click on latest deployment → View Function Logs

---

## Still Not Working?

1. **Check Browser Console** (F12)
   - Look for error messages
   - Note any failed network requests

2. **Check Network Tab** (F12 → Network)
   - See which API calls are failing
   - Check response codes

3. **Verify Environment Variables**
   - Vercel Dashboard → Project → Settings → Environment Variables
   - Make sure ALL variables are set for "Production" environment

4. **Test Backend Directly**
   - Visit `https://your-backend-url.vercel.app/health`
   - Should return: `{"status":"ok","timestamp":"...","uptime":...}`

5. **Check Firebase Console**
   - Verify authorized domains
   - Check Firebase authentication logs
   - Verify Firestore rules allow read/write

---

## Contact / Support

If issues persist:
1. Check GitHub Issues: https://github.com/lavesh00/Happy-Delivery/issues
2. Review deployment logs in Vercel Dashboard
3. Test locally first: `npm start` (frontend) and `npm run dev` (backend)

---

## Last Resort: Complete Redeployment

```bash
# Delete existing Vercel projects (in dashboard)
# Then:

# Fresh backend deployment
cd backend
rm -rf .vercel  # or delete .vercel folder
vercel --prod
# Add all environment variables in dashboard
vercel --prod  # Redeploy with env vars

# Fresh frontend deployment
cd ../frontend
rm -rf .vercel  # or delete .vercel folder
vercel --prod
# Add all environment variables in dashboard
vercel --prod  # Redeploy with env vars
```

