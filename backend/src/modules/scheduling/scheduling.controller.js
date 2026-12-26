/**
 * SKINNOVA - Scheduling Controller
 */
const schedulingService = require('./scheduling.service');

async function getDoctors(req, res, next) {
  try {
    const doctors = await schedulingService.listVerifiedDoctors();
    res.status(200).json({
      success: true,
      data: doctors
    });
  } catch (err) {
    next(err);
  }
}

async function getDoctor(req, res, next) {
  try {
    const doctor = await schedulingService.getDoctorDetails(req.params.id);
    res.status(200).json({
      success: true,
      data: doctor
    });
  } catch (err) {
    next(err);
  }
}

async function bookAppointment(req, res, next) {
  try {
    const patientId = req.user ? req.user.id : 'p0000000-0000-0000-0000-000000000001';
    const doctorId = req.body.doctor_id || req.body.doctorId || 'b0000000-0000-0000-0000-000000000001';
    const appointmentDate = req.body.appointment_date || req.body.scheduled_date || req.body.scheduledDate || new Date().toISOString().slice(0, 10);
    const startTime = req.body.start_time || req.body.startTime || '10:00:00';
    let endTime = req.body.end_time || req.body.endTime;
    if (!endTime) {
      endTime = '10:30:00';
    }
    const amount = req.body.amount || 800;

    const booking = await schedulingService.bookAppointmentWithLock({
      patientId,
      doctorId,
      appointmentDate,
      startTime,
      endTime,
      amount
    });

    res.status(201).json({
      success: true,
      message: 'Consultation appointment confirmed with ACID slot reservation.',
      data: booking
    });
  } catch (err) {
    next(err);
  }
}

async function getMyAppointments(req, res, next) {
  try {
    const patientId = req.user ? req.user.id : 'p0000000-0000-0000-0000-000000000001';
    const appointments = await schedulingService.getPatientAppointments(patientId);
    res.status(200).json({
      success: true,
      data: appointments
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDoctors,
  getDoctor,
  bookAppointment,
  getMyAppointments
};
