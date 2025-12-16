const { verifyToken: verifySupabaseToken } = require('../utils/supabase');

// Middleware to verify Supabase JWT token
const verifyToken = async (req, res, next) => {
  // Skip authentication for OPTIONS requests (CORS preflight)
  if (req.method === 'OPTIONS') {
    return next();
  }

  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Unauthorized - No token provided',
      });
    }

    const token = authHeader.split('Bearer ')[1];

    // Verify the token with Supabase
    const user = await verifySupabaseToken(token);
    
    // Attach user info to request
    req.user = {
      uid: user.id,
      id: user.id,
      email: user.email,
    };

    next();
  } catch (error) {
    console.error('Token verification error:', error);
    return res.status(401).json({
      error: 'Unauthorized - Invalid token',
    });
  }
};

module.exports = {
  verifyToken,
};

