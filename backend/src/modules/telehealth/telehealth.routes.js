/**
 * SKINNOVA - Telehealth Routes
 */
const express = require('express');
const router = express.Router();
const telehealthController = require('./telehealth.controller');
const { authenticate, requireRole } = require('../../middlewares/auth.middleware');
const { auditPhiAccess } = require('../../middlewares/hipaa.middleware');

// Generate WebRTC room token (supports authenticated or demo)
router.get(
  '/room/:appointmentId',
  auditPhiAccess('TELEHEALTH_ROOM_CONNECT', 'telehealth_sessions'),
  telehealthController.getRoomCredentials
);

// Doctor Digital Prescription Issuance
router.post(
  '/prescribe',
  authenticate,
  requireRole(['doctor', 'admin']),
  auditPhiAccess('FHIR_PRESCRIPTION_ISSUE', 'telehealth_sessions'),
  telehealthController.prescribe
);

module.exports = router;
