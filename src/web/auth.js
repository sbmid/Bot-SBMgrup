/**
 * Simple Authentication Middleware
 * Username: azrial
 * Password: azrialbotsbm
 */

import crypto from 'crypto';

// Simple session storage (in-memory)
const sessions = new Map();

// Credentials
const CREDENTIALS = {
  username: 'azrial',
  password: 'azrialbotsbm'
};

// Generate session token
function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

// Check if request is authenticated
export function isAuthenticated(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '') || 
                req.cookies?.auth_token ||
                req.query.token;
  
  if (token && sessions.has(token)) {
    const session = sessions.get(token);
    
    // Check if session expired (24 hours)
    if (Date.now() - session.createdAt < 24 * 60 * 60 * 1000) {
      req.user = session.user;
      return next();
    } else {
      // Session expired
      sessions.delete(token);
    }
  }
  
  // Not authenticated
  return res.status(401).json({
    success: false,
    error: 'Unauthorized',
    message: 'Please login first'
  });
}

// Login endpoint handler
export function login(req, res) {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({
      success: false,
      error: 'Missing credentials',
      message: 'Username and password required'
    });
  }
  
  // Verify credentials
  if (username === CREDENTIALS.username && password === CREDENTIALS.password) {
    // Generate token
    const token = generateToken();
    
    // Store session
    sessions.set(token, {
      user: { username },
      createdAt: Date.now()
    });
    
    // Set cookie (optional)
    res.cookie('auth_token', token, {
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      sameSite: 'strict'
    });
    
    return res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: { username },
        expiresIn: 86400 // 24 hours in seconds
      }
    });
  } else {
    return res.status(401).json({
      success: false,
      error: 'Invalid credentials',
      message: 'Username or password incorrect'
    });
  }
}

// Logout endpoint handler
export function logout(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '') || 
                req.cookies?.auth_token;
  
  if (token) {
    sessions.delete(token);
  }
  
  res.clearCookie('auth_token');
  
  return res.json({
    success: true,
    message: 'Logout successful'
  });
}

// Check auth status
export function checkAuth(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '') || 
                req.cookies?.auth_token;
  
  if (token && sessions.has(token)) {
    const session = sessions.get(token);
    
    if (Date.now() - session.createdAt < 24 * 60 * 60 * 1000) {
      return res.json({
        success: true,
        authenticated: true,
        user: session.user
      });
    } else {
      sessions.delete(token);
    }
  }
  
  return res.json({
    success: true,
    authenticated: false
  });
}

// Clean expired sessions (run periodically)
setInterval(() => {
  const now = Date.now();
  const expired = [];
  
  sessions.forEach((session, token) => {
    if (now - session.createdAt >= 24 * 60 * 60 * 1000) {
      expired.push(token);
    }
  });
  
  expired.forEach(token => sessions.delete(token));
  
  if (expired.length > 0) {
    console.log(`[Auth] Cleaned ${expired.length} expired sessions`);
  }
}, 60 * 60 * 1000); // Every hour
