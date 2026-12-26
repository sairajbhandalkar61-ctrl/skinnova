/**
 * SKINNOVA - Diagnostics Routes
 */
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const config = require('../../config');
const diagnosticsController = require('./diagnostics.controller');
const { authenticate } = require('../../middlewares/auth.middleware');
const { auditPhiAccess } = require('../../middlewares/hipaa.middleware');
const { rateLimiter } = require('../../middlewares/rateLimiter.middleware');

// Ensure uploads directory exists
if (!fs.existsSync(config.uploadDir)) {
  fs.mkdirSync(config.uploadDir, { recursive: true });
}

// Multer storage engine
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, config.uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `scan_${Date.now()}_${Math.random().toString(36).substring(7)}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 } // 15MB 4K clinical capture limit
});

// Diagnostic Scan Inference Endpoint (supports authenticated user or demo guest)
router.post(
  '/analyze',
  rateLimiter({ maxRequests: 20, windowMs: 60000 }), // Rate limit to prevent GPU flood
  upload.single('skin_image'),
  auditPhiAccess('AI_DIAGNOSTIC_INFERENCE', 'diagnostic_sessions'),
  diagnosticsController.analyzeScan
);

// Diagnostic History
router.get(
  '/history',
  authenticate,
  auditPhiAccess('DIAGNOSTIC_HISTORY_VIEW', 'diagnostic_sessions'),
  diagnosticsController.getHistory
);

module.exports = router;
