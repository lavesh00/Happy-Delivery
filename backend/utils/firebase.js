const admin = require('firebase-admin');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

// Initialize Firebase Admin SDK
let initialized = false;

try {
  let serviceAccount;

  // Preferred: load from service account JSON file
  if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
    // Resolve relative to backend root, not this file
    const resolvedPath = path.resolve(
      __dirname,
      '..',
      process.env.FIREBASE_SERVICE_ACCOUNT_PATH
    );
    // eslint-disable-next-line import/no-dynamic-require, global-require
    serviceAccount = require(resolvedPath);
  } else if (
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_PRIVATE_KEY &&
    process.env.FIREBASE_CLIENT_EMAIL
  ) {
    // Fallback: use individual environment variables
    serviceAccount = {
      type: 'service_account',
      project_id: process.env.FIREBASE_PROJECT_ID,
      private_key: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      client_email: process.env.FIREBASE_CLIENT_EMAIL,
    };
  } else {
    throw new Error(
      'Firebase credentials are missing. Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_PROJECT_ID, FIREBASE_PRIVATE_KEY, FIREBASE_CLIENT_EMAIL.'
    );
  }

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    storageBucket: `${process.env.FIREBASE_PROJECT_ID}.appspot.com`,
  });

  initialized = true;
  console.log('Firebase Admin initialized successfully');
} catch (error) {
  console.error('Error initializing Firebase Admin:', error);
}

if (!initialized) {
  // Fail fast with a clear message instead of throwing later when services are used
  throw new Error(
    'Firebase Admin was not initialized. Check your backend/.env and firebase-adminsdk.json path.'
  );
}

// Export Firebase services
const db = admin.firestore();
const auth = admin.auth();
const storage = admin.storage();
const messaging = admin.messaging();

module.exports = {
  admin,
  db,
  auth,
  storage,
  messaging,
};

