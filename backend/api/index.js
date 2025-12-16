const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from parent directory
dotenv.config({ path: path.join(__dirname, '..', '.env') });

// Import Supabase (must be after dotenv)
try {
  require('../utils/supabase');
  console.log('Supabase initialized successfully');
} catch (error) {
  console.error('Supabase initialization error:', error);
}

// Create Express app
const app = express();

// Express CORS - allow any origin (production is protected by Firebase auth)
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  // Add timeout to prevent hanging requests
  req.setTimeout(30000); // 30 seconds
  res.setTimeout(30000);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  const supabaseConfigured = !!(
    process.env.SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    supabase: supabaseConfigured ? 'configured' : 'missing credentials',
  });
});

// Import routes
const deliveryRoutes = require('../routes/deliveries');

// API Routes
app.get('/api', (req, res) => {
  res.json({
    message: 'Happy Delivery API',
    version: '1.0.0',
  });
});

// Mount routes
app.use('/api/deliveries', deliveryRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: {
      message: err.message || 'Internal Server Error',
      status: err.status || 500,
    },
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: {
      message: 'Route not found',
      status: 404,
    },
  });
});

// Export for Vercel
module.exports = app;

