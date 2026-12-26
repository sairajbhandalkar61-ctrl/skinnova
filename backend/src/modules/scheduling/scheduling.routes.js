/**
 * SKINNOVA - Scheduling Routes
 */
const express = require('express');
const router = express.Router();
const schedulingController = require('./scheduling.controller');
const { authenticate } = require('../../middlewares/auth.middleware');
const { auditPhiAccess } = require('../../middlewares/hipaa.middleware');

// Public listing of verified dermatologists
router.get('/doctors', schedulingController.getDoctors);
router.get('/doctors/:id', schedulingController.getDoctor);

// Appointment booking (supports user authentication or demo guest)
router.post('/book', auditPhiAccess('APPOINTMENT_RESERVATION', 'appointments'), schedulingController.bookAppointment);
router.get('/my-appointments', authenticate, auditPhiAccess('APPOINTMENTS_VIEW', 'appointments'), schedulingController.getMyAppointments);

module.exports = router;
