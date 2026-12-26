/**
 * SKINNOVA - Telehealth Controller
 */
const telehealthService = require('./telehealth.service');

async function getRoomCredentials(req, res, next) {
  try {
    const { appointmentId } = req.params;
    const userId = req.user ? req.user.id : 'demo-user';
    const userRole = req.user ? req.user.role : 'patient';

    const credentials = await telehealthService.createTelehealthRoom(appointmentId, userId, userRole);
    res.status(200).json({
      success: true,
      message: 'WebRTC room credentials generated with clinical constraints.',
      data: credentials
    });
  } catch (err) {
    next(err);
  }
}

async function prescribe(req, res, next) {
  try {
    const { appointment_id, patient_id, diagnosis_icd11, medications, instructions } = req.body;
    const doctorId = req.user ? req.user.id : 'd0000000-0000-0000-0000-000000000001';

    if (!appointment_id || !medications) {
      return res.status(400).json({
        success: false,
        error_code: 'VALIDATION_FAILED',
        message: 'appointment_id and medications are required.'
      });
    }

    const rx = await telehealthService.issuePrescription({
      appointmentId: appointment_id,
      doctorId,
      patientId: patient_id || 'p0000000-0000-0000-0000-000000000001',
      diagnosisIcd11: diagnosis_icd11,
      medications,
      instructions
    });

    res.status(201).json({
      success: true,
      message: 'ABDM FHIR digital prescription issued and digitally signed.',
      data: rx
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getRoomCredentials,
  prescribe
};
