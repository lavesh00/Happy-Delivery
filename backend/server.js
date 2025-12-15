const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const { Server } = require('socket.io');

// Load environment variables
dotenv.config();

// Import Firebase
require('./utils/firebase');

// Create Express app
const app = express();
const server = http.createServer(app);

// Configure CORS origins
const allowedOrigins = [
  'http://localhost:3000',
  'https://happy-delivery-frontend.vercel.app',
  process.env.CORS_ORIGIN
].filter(Boolean);

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
});

// Middleware
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl, Postman)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) === -1) {
      const msg = 'The CORS policy for this site does not allow access from the specified origin.';
      return callback(new Error(msg), false);
    }
    return callback(null, true);
  },
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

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
const { auth } = require('./utils/firebase');

// Socket.IO connection handler with authentication
io.on('connection', async (socket) => {
  console.log('User connected:', socket.id);

  // Authenticate socket connection
  try {
    const token = socket.handshake.auth.token;
    if (token) {
      const decodedToken = await auth.verifyIdToken(token);
      socket.user = {
        uid: decodedToken.uid,
        email: decodedToken.email,
      };
      console.log('Socket authenticated for user:', socket.user.uid);
    } else {
      console.log('Socket connection without authentication');
    }
  } catch (error) {
    console.error('Socket authentication error:', error);
  }

  // Initialize socket handlers
  handleDeliverySocket(io, socket);
  handleChatSocket(io, socket);

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Make io accessible to routes
app.set('io', io);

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

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
  });
});

module.exports = { app, io };

