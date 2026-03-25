const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');
const http = require('http');
const { Server } = require('socket.io');
const logger = require('./utils/logger');

// Load environment variables
dotenv.config();

// Import Supabase
require('./utils/supabase');

// Create Express app
const app = express();
const server = http.createServer(app);

// Strict CORS allowlist — no wildcard fallback
const ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'https://happy-delivery-frontend.vercel.app',
  'https://happy-delivery-frontend-nu.vercel.app',
  'https://happy-delivery-one.vercel.app',
  ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map(o => o.trim()) : []),
];

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
    // Allow any vercel.app subdomain (covers all preview/prod deployment URLs)
    if (origin.endsWith('.vercel.app')) return callback(null, true);
    callback(new Error('CORS policy: origin not allowed'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

// Initialize Socket.IO with strict CORS
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
      if (origin.endsWith('.vercel.app')) return callback(null, true);
      callback(new Error('CORS policy: origin not allowed'));
    },
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// CORS must be registered before helmet so OPTIONS preflight is handled first
app.options('*', cors(corsOptions));
app.use(cors(corsOptions));

// Security headers (after CORS so preflight isn't blocked)
app.use(helmet());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, { ip: req.ip });
  next();
});

// Rate limiting: 100 requests per 15 minutes per IP on all API routes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', apiLimiter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Import routes
const deliveryRoutes = require('./routes/deliveries');

// API Routes
app.get('/api', (req, res) => {
  res.json({
    message: 'Happy Delivery API',
    version: '1.0.0',
  });
});

// Mount routes
app.use('/api/deliveries', deliveryRoutes);

// Import socket handlers
const { handleDeliverySocket } = require('./socket/deliverySocket');
const { handleChatSocket } = require('./socket/chatSocket');
const { verifyToken } = require('./utils/supabase');

// Socket.IO connection handler with authentication
io.on('connection', async (socket) => {
  // Authenticate socket connection — disconnect immediately if no valid token
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      socket.disconnect(true);
      return;
    }
    const user = await verifyToken(token);
    socket.user = {
      uid: user.id,
      id: user.id,
      email: user.email,
      token,
    };
    logger.info('Socket authenticated for user:', socket.user.uid);
  } catch (error) {
    logger.error('Socket authentication error:', error.message);
    socket.disconnect(true);
    return;
  }

  logger.info('User connected:', socket.id);

  // Initialize socket handlers
  handleDeliverySocket(io, socket);
  handleChatSocket(io, socket);

  socket.on('disconnect', () => {
    logger.info('User disconnected:', socket.id);
  });
});

// Make io accessible to routes
app.set('io', io);

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Error:', err.message, err.stack);
  res.status(err.status || 500).json({
    error: {
      message: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : err.message,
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

// In local/dev mode start HTTP server; on Vercel we export the app as a serverless function
const PORT = process.env.PORT || 5000;

if (!process.env.VERCEL) {
  server.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`);
    logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });

  // Graceful shutdown: close sockets first, then HTTP server
  const shutdown = () => {
    logger.info('Shutdown signal received: closing gracefully');
    io.close(() => {
      logger.info('Socket.IO closed');
      server.close(() => {
        logger.info('HTTP server closed');
        process.exit(0);
      });
    });
    // Force exit after 10 seconds if graceful shutdown stalls
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

// For Vercel (@vercel/node), export the Express app as the default handler
module.exports = app;
