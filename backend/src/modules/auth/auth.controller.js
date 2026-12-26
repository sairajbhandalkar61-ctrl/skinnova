/**
 * SKINNOVA - Authentication Controller
 */
const authService = require('./auth.service');

async function register(req, res, next) {
  try {
    const { email, password, full_name, role, phone, abha_id, fitzpatrick_type } = req.body;
    if (!email || !password || !full_name) {
      return res.status(400).json({
        success: false,
        error_code: 'VALIDATION_FAILED',
        message: 'email, password, and full_name are required fields.'
      });
    }

    const data = await authService.registerUser({
      email,
      password,
      full_name,
      role,
      phone,
      abha_id,
      fitzpatrick_type
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      data
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error_code: 'VALIDATION_FAILED',
        message: 'email and password are required.'
      });
    }

    const data = await authService.loginUser({ email, password });
    res.status(200).json({
      success: true,
      message: 'Login successful.',
      data
    });
  } catch (err) {
    next(err);
  }
}

async function getProfile(req, res, next) {
  try {
    const data = await authService.getProfile(req.user.id);
    res.status(200).json({
      success: true,
      data
    });
  } catch (err) {
    next(err);
  }
}

async function verifyDoctor(req, res, next) {
  try {
    const { nmc_license_number } = req.body;
    if (!nmc_license_number) {
      return res.status(400).json({
        success: false,
        error_code: 'VALIDATION_FAILED',
        message: 'nmc_license_number is required.'
      });
    }

    const data = await authService.verifyDoctorLicense(req.user.id, nmc_license_number);
    res.status(200).json({
      success: true,
      message: 'National Medical Commission (NMC) license verified successfully.',
      data
    });
  } catch (err) {
    next(err);
  }
}

async function linkAbha(req, res, next) {
  try {
    const { abha_id } = req.body;
    if (!abha_id) {
      return res.status(400).json({
        success: false,
        error_code: 'VALIDATION_FAILED',
        message: 'abha_id is required.'
      });
    }

    const data = await authService.linkAbhaId(req.user.id, abha_id);
    res.status(200).json({
      success: true,
      message: 'ABHA Health ID linked and verified under ABDM M1 milestone.',
      data
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  getProfile,
  verifyDoctor,
  linkAbha
};
