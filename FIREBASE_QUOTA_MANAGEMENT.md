# Firebase Quota Management Guide

## 🔴 Firebase Quota Exceeded Error

**Error Message:**
```
FirebaseError: [code=resource-exhausted]: Quota exceeded
```

This means your Firebase free tier limits have been reached.

---

## 📊 Firebase Free Tier Limits (Spark Plan)

### Firestore (Database)
- **Read operations:** 50,000 per day
- **Write operations:** 20,000 per day
- **Delete operations:** 20,000 per day
- **Stored data:** 1 GB
- **Network egress:** 10 GB per month

### Authentication
- **Verifications:** Unlimited (free)

### Storage
- **Stored data:** 5 GB
- **Downloads:** 1 GB per day
- **Uploads:** 1 GB per day

### Cloud Functions
- **Not available** on free tier

---

## 🚨 Why Quota Gets Exceeded Quickly

### Real-Time Listeners (onSnapshot)
**Problem:** Each page load/refresh creates new listeners
- Sender page: 1 listener per delivery
- Home page: 1 listener for active deliveries
- Multiple tabs = multiple listeners = 10x reads

**Example:**
- Load Sender page: **1 read**
- Each update from partner: **1 read per change**
- 10 refreshes = **10+ reads minimum**
- 100 users testing = **1000+ reads in minutes**

### Testing & Development
- Creating test deliveries
- Refreshing pages frequently
- Multiple developers testing simultaneously
- Real-time updates triggering repeatedly

---

## ✅ Immediate Solutions

### Solution 1: Wait for Daily Reset
- Firebase free tier resets **daily at midnight Pacific Time (UTC-8)**
- Your app will work again after reset
- **Temporary** - will happen again tomorrow

### Solution 2: Upgrade to Blaze Plan (Recommended)
**Blaze (Pay as you go):**
- Free tier limits still apply
- Only pay for usage beyond free tier
- Very cheap for small apps ($0-5/month typically)
- Set budget alerts to avoid surprises

**To Upgrade:**
1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project
3. Click **Upgrade** in left sidebar
4. Choose **Blaze Plan**
5. Set budget alert (recommended: $5-10)

**Cost Estimate for Happy Delivery:**
- 100,000 reads: $0.06
- 100,000 writes: $0.18
- Most student projects: **$1-3/month**

### Solution 3: Optimize Usage (Do This Anyway!)

---

## 🛠️ Optimization Strategies

### 1. Reduce Real-Time Listeners

**Bad (Current):**
```javascript
// Every page load creates a new listener
useEffect(() => {
  const unsubscribe = onSnapshot(docRef, (doc) => {
    // Updates on every change
  });
  return () => unsubscribe();
}, []);
```

**Better:**
```javascript
// Fetch once, then poll for updates less frequently
useEffect(() => {
  const fetchData = async () => {
    const doc = await getDoc(docRef);
    // ...
  };
  
  fetchData();
  const interval = setInterval(fetchData, 10000); // Poll every 10 sec
  
  return () => clearInterval(interval);
}, []);
```

### 2. Implement Pagination

Instead of fetching all deliveries:
```javascript
// Limit results
const q = query(collection(db, 'deliveries'), limit(10));
```

### 3. Cache Data Locally

Use localStorage to cache data:
```javascript
// Save to localStorage
localStorage.setItem('deliveries', JSON.stringify(deliveries));

// Load from cache first
const cached = localStorage.getItem('deliveries');
if (cached) {
  setDeliveries(JSON.parse(cached));
}
```

### 4. Disable Real-Time in Development

Add environment check:
```javascript
if (process.env.NODE_ENV === 'production') {
  // Use real-time listeners
} else {
  // Use manual refresh in development
}
```

### 5. Use Firestore Offline Persistence

Enable offline mode:
```javascript
import { enableIndexedDbPersistence } from 'firebase/firestore';

enableIndexedDbPersistence(db).catch((err) => {
  if (err.code == 'failed-precondition') {
    // Multiple tabs open
  } else if (err.code == 'unimplemented') {
    // Browser doesn't support
  }
});
```

---

## 📈 Monitor Usage

### Check Current Usage

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project
3. Click **Usage and billing** in left sidebar
4. View usage for:
   - Firestore reads/writes/deletes
   - Storage uploads/downloads
   - Authentication

### Set Up Usage Alerts

1. Firebase Console → **Usage and billing**
2. Click **Budget Alerts**
3. Set alert at **80% of free tier**
4. Add your email
5. Get notified before quota runs out

---

## 🎯 Best Practices for Student Projects

### Development Phase
1. ✅ Use emulators for testing (free, unlimited)
2. ✅ Limit test data to minimum needed
3. ✅ Clear test data regularly
4. ✅ Use single test account
5. ✅ Avoid real-time listeners in development

### Production Phase
1. ✅ Upgrade to Blaze with $5 budget alert
2. ✅ Implement caching
3. ✅ Use pagination
4. ✅ Optimize queries
5. ✅ Monitor usage weekly

### Cost Control
- Set Firebase budget alerts
- Set Google Cloud budget alerts
- Review usage monthly
- Delete unused data
- Optimize queries based on usage patterns

---

## 🔧 Temporary Workarounds (Until Quota Resets)

### Option 1: Create New Firebase Project
1. Create new Firebase project (free)
2. Update environment variables
3. Migrate essential data
4. **Drawback:** Loses existing data

### Option 2: Use Different Google Account
1. Create new Google account
2. Create new Firebase project
3. Same as Option 1

### Option 3: Reduce Functionality
1. Disable real-time updates temporarily
2. Use manual refresh buttons
3. Cache data aggressively
4. Limit number of active users

---

## 📝 Current Happy Delivery Usage

### High Usage Components
1. **Sender Page:** Real-time listener on delivery document
2. **Home Page:** Fetches all active deliveries on load
3. **Delivery Partner Page:** Fetches nearby deliveries frequently
4. **Chat:** Not yet implemented (will add more usage)

### Estimated Daily Usage (10 active users)
- **Reads:** ~1,000-2,000 (within limit)
- **Writes:** ~200-500 (within limit)

### Estimated Daily Usage (100 active users)
- **Reads:** ~10,000-20,000 (approaching limit)
- **Writes:** ~2,000-5,000 (within limit)

### With Real-Time Chat
- **Additional reads:** +50-100 per active chat
- **Additional writes:** +20-50 per active chat
- **Can quickly exceed free tier**

---

## 🎓 Student-Friendly Alternatives

### For Testing Only
1. **Firebase Emulators** (free, unlimited)
   ```bash
   firebase emulators:start
   ```

2. **Supabase** (generous free tier)
   - 50,000 API requests/month
   - 500 MB database
   - 1 GB file storage

3. **MongoDB Atlas** (free tier)
   - 512 MB storage
   - Shared CPU
   - Unlimited reads/writes

### For Production
1. **Firebase Blaze** with budget alerts
2. **Vercel** KV storage (generous free tier)
3. **Planetscale** (free MySQL database)

---

## ⚠️ Important Notes

1. **Don't abuse free tiers** - Set up proper error handling
2. **Monitor usage daily** during development
3. **Upgrade before launch** if expecting real users
4. **Set budget alerts** immediately after upgrading
5. **Test with emulators** during development

---

## 🆘 Emergency Actions

If quota exceeded and can't wait:

1. **Stop all active apps** (close all browser tabs)
2. **Disable real-time listeners** in code
3. **Add error handling** for quota errors
4. **Implement retry logic** with exponential backoff
5. **Upgrade to Blaze** if urgent

---

## 📚 Resources

- [Firebase Pricing](https://firebase.google.com/pricing)
- [Firestore Usage Limits](https://firebase.google.com/docs/firestore/quotas)
- [Optimize Firestore Usage](https://firebase.google.com/docs/firestore/best-practices)
- [Firebase Emulators](https://firebase.google.com/docs/emulator-suite)

---

## 🎯 Recommended Action for Happy Delivery

**For Development/Testing:**
1. Wait for daily quota reset
2. Use Firebase emulators for local testing
3. Limit testing to essential flows only

**For Production Launch:**
1. **Upgrade to Blaze plan** before deploying
2. Set budget alert at $5
3. Implement usage optimizations
4. Monitor usage weekly
5. Expected cost: **$1-3/month** for small user base

---

**Remember:** The free tier is designed for learning and small projects. For any real usage, upgrading is expected and costs are minimal!

