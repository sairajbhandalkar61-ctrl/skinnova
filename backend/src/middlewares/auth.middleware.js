/**
 * SKINNOVA - Authentication & Role-Based Access Control (RBAC)
 * Supports Patient, Verified Doctor, and System Admin roles
 */
const jwt = require('jsonwebtoken');
const config = require('../config');

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error_code: 'AUTH_TOKEN_MISSING',
      message: 'Authorization token required. Please provide a valid Bearer JWT.'
    });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error_code: 'AUTH_TOKEN_INVALID',
      message: 'Authentication token is invalid or has expired.'
    });
  }
}

function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error_code: 'AUTH_REQUIRED',
        message: 'Authentication required prior to role evaluation.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error_code: 'RBAC_FORBIDDEN',
        message: `Forbidden: Role '${req.user.role}' is not authorized to access this resource. Allowed: [${allowedRoles.join(', ')}]`
      });
    }

    next();
  };
}

module.exports = {
  authenticate,
  requireRole
};
