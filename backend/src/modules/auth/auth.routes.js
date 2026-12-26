/**
 * SKINNOVA - Authentication Routes
 */
const express = require('express');
const router = express.Router();
const authController = require('./auth.controller');
const { authenticate, requireRole } = require('../../middlewares/auth.middleware');
const { auditPhiAccess } = require('../../middlewares/hipaa.middleware');

// Public endpoints
router.post('/register', auditPhiAccess('USER_REGISTER', 'users'), authController.register);
router.post('/login', auditPhiAccess('USER_LOGIN', 'users'), authController.login);

// Authenticated endpoints
router.get('/me', authenticate, auditPhiAccess('USER_PROFILE_VIEW', 'users'), authController.getProfile);
router.post('/verify-doctor', authenticate, requireRole(['doctor', 'admin']), auditPhiAccess('DOCTOR_NMC_VERIFICATION', 'doctor_profiles'), authController.verifyDoctor);
router.post('/link-abha', authenticate, auditPhiAccess('ABHA_IDENTITY_LINK', 'users'), authController.linkAbha);

module.exports = router;
