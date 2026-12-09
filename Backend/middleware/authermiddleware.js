const jwt = require('jsonwebtoken');

const extractToken = (req) => {
  if (req.cookies && req.cookies.token) {
    return req.cookies.token;
  }

  const authHeader = req.header('Authorization') || req.header('authorization');
  if (authHeader && /^Bearer\s+/i.test(authHeader)) {
    return authHeader.replace(/^Bearer\s+/i, '').trim();
  }

  return null;
};

const protect = (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({
      success: false,
      msg: 'Access denied. Please login.',
      message: 'Access denied. No token provided.',
    });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({
      success: false,
      message: 'Server authentication configuration error',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded || !decoded.id) {
      return res.status(401).json({
        success: false,
        msg: 'Invalid token',
        message: 'Invalid token',
      });
    }

    req.user = {
      id: decoded.id,
      role: decoded.role || 'user',
    };
    next();
  } catch {
    return res.status(401).json({
      success: false,
      msg: 'Invalid or expired token',
      message: 'Invalid or expired token',
    });
  }
};

module.exports = protect;
module.exports.protect = protect;
module.exports.extractToken = extractToken;
