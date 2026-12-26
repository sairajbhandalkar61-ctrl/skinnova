/**
 * SKINNOVA - Core Configuration & Clinical Thresholds
 * Smart India Hackathon (SIH) 2026
 */
require('dotenv').config();
const path = require('path');

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  jwtSecret: process.env.JWT_SECRET || 'skinnova_sih_super_secure_jwt_secret_2026_dermatology_grade',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  uploadDir: path.resolve(__dirname, '../../uploads'),
  databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/skinnova',
  abdmFacilityId: process.env.ABDM_FACILITY_ID || 'IN-ABDM-DERMA-99214',

  // Medical Decision Engine & 98% Pure Accuracy Verification Parameters
  medicalThresholds: {
    // Bayesian Monte Carlo Dropout variance threshold (sigma^2 <= 0.08 indicates high confidence)
    bayesianUncertaintyMax: 0.08,
    // Consensus voting threshold between Swin-V2, ConvNeXt-Base, and SAM-Med2D
    ensembleAgreementMin: 0.95,
    // Maximum allowable comedogenic index for acne-safe recommendations
    maxComedogenicRating: 2,
    // Telehealth video quality target
    telehealthTargetResolution: '1080p',
    // Emergency clinical escalation conditions requiring doctor consultation
    emergencyConditions: ['Melanoma', 'Erythroderma', 'Stevens-Johnson Syndrome', 'Cellulitis', 'Severe Cystic Acne']
  }
};
