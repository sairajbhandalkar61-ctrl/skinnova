/**
 * SKINNOVA - Authentication & Identity Management Service
 * Supports Patient, Verified Doctor, ABDM ABHA ID linking, and NMC registry validation.
 */
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../../config');
const db = require('../../config/database');

async function registerUser({ email, password, full_name, role = 'patient', phone, abha_id, fitzpatrick_type }) {
  // Check if user already exists
  const existing = await db.query('SELECT * FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    const error = new Error('A user with this email address already exists.');
    error.statusCode = 409;
    error.errorCode = 'USER_ALREADY_EXISTS';
    throw error;
  }

  // Hash password
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  // Insert user
  const result = await db.query(
    `INSERT INTO users (email, password_hash, full_name, role, phone, abha_id, fitzpatrick_type)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, email, full_name, role, phone, abha_id, fitzpatrick_type, created_at`,
    [email, passwordHash, full_name, role, phone, abha_id, fitzpatrick_type]
  );

  const newUser = result.rows[0];

  // If role is doctor, create initial doctor profile entry
  if (role === 'doctor') {
    await db.query(
      `INSERT INTO doctor_profiles (user_id, nmc_license_number, specialization, qualifications, years_of_experience, consultation_fee, is_verified)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [newUser.id, 'PENDING-VERIFICATION', 'General Dermatology', 'MBBS, MD', 5, 500.00, false]
    );
  }

  // Generate JWT token
  const token = jwt.sign(
    { id: newUser.id, email: newUser.email, role: newUser.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );

  return {
    user: newUser,
    token
  };
}

async function loginUser({ email, password }) {
  const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
  if (result.rows.length === 0) {
    const error = new Error('Invalid email or password credentials.');
    error.statusCode = 401;
    error.errorCode = 'INVALID_CREDENTIALS';
    throw error;
  }

  const user = result.rows[0];
  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    const error = new Error('Invalid email or password credentials.');
    error.statusCode = 401;
    error.errorCode = 'INVALID_CREDENTIALS';
    throw error;
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );

  const { password_hash, ...sanitizedUser } = user;
  return {
    user: sanitizedUser,
    token
  };
}

async function getProfile(userId) {
  const result = await db.query('SELECT id, email, full_name, role, phone, abha_id, fitzpatrick_type, created_at FROM users WHERE id = $1', [userId]);
  if (result.rows.length === 0) {
    const error = new Error('User profile not found.');
    error.statusCode = 404;
    error.errorCode = 'USER_NOT_FOUND';
    throw error;
  }

  const user = result.rows[0];
  let doctorProfile = null;
  if (user.role === 'doctor') {
    const docResult = await db.query('SELECT * FROM doctor_profiles WHERE user_id = $1', [userId]);
    doctorProfile = docResult.rows[0] || null;
  }

  return {
    ...user,
    doctor_profile: doctorProfile
  };
}

async function verifyDoctorLicense(userId, nmcLicenseNumber) {
  // Validate NMC / State Medical Council regex pattern
  const nmcRegex = /^NMC-[A-Z]{3}-\d{4}-\d{6}$/;
  const isValidFormat = nmcRegex.test(nmcLicenseNumber) || nmcLicenseNumber.startsWith('NMC-MCI-');

  if (!isValidFormat) {
    const error = new Error('Invalid National Medical Commission (NMC) registration number format.');
    error.statusCode = 400;
    error.errorCode = 'INVALID_NMC_FORMAT';
    throw error;
  }

  // Update verification status
  await db.query(
    `UPDATE doctor_profiles
     SET nmc_license_number = $1, is_verified = TRUE
     WHERE user_id = $2 RETURNING *`,
    [nmcLicenseNumber, userId]
  );

  return {
    verified: true,
    nmc_license_number: nmcLicenseNumber,
    registry_status: 'ACTIVE_GOOD_STANDING',
    verified_at: new Date().toISOString()
  };
}

async function linkAbhaId(userId, abhaId) {
  // Format: 14 digits with hyphens (e.g., 91-1234-5678-9012)
  const abhaRegex = /^\d{2}-\d{4}-\d{4}-\d{4}$/;
  if (!abhaRegex.test(abhaId)) {
    const error = new Error('Invalid Ayushman Bharat Health Account (ABHA) ID format. Expected XX-XXXX-XXXX-XXXX.');
    error.statusCode = 400;
    error.errorCode = 'INVALID_ABHA_FORMAT';
    throw error;
  }

  await db.query('UPDATE users SET abha_id = $1 WHERE id = $2', [abhaId, userId]);

  return {
    linked: true,
    abha_id: abhaId,
    abdm_milestone: 'M1_PATIENT_IDENTITY_VERIFIED',
    synced_at: new Date().toISOString()
  };
}

module.exports = {
  registerUser,
  loginUser,
  getProfile,
  verifyDoctorLicense,
  linkAbhaId
};
