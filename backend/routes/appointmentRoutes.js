const express = require('express');
const pool = require('../config/db');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const router = express.Router();

// POST /api/appointments (Patient books a slot)
router.post('/', authenticate, authorizeRoles('PATIENT'), async (req, res, next) => {
  try {
    const { doctor_id, appointment_date, slot_time, reason } = req.body;
    if (!doctor_id || !appointment_date || !slot_time) {
      return res.status(400).json({ message: 'Doctor, date, and slot time are required' });
    }

    // Validate past date
    const today = new Date().toISOString().split('T')[0];
    if (appointment_date < today) {
      return res.status(400).json({ message: 'Invalid date/slot: Cannot book a past date' });
    }

    // Get patient record
    const [patients] = await pool.query('SELECT id FROM patients WHERE user_id = ?', [req.user.id]);
    if (patients.length === 0) return res.status(404).json({ message: 'Patient profile not found' });
    const patient_id = patients[0].id;

    // Verify doctor is active & working on that day/slot
    const [doctors] = await pool.query(
      `SELECT d.* FROM doctors d
       JOIN users u ON u.id = d.user_id
       WHERE d.id = ? AND d.is_available = TRUE AND u.is_active = TRUE`,
      [doctor_id]
    );
    if (doctors.length === 0) return res.status(404).json({ message: 'Doctor unavailable' });

    const timings = typeof doctors[0].timings === 'string' ? JSON.parse(doctors[0].timings) : doctors[0].timings;
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayName = dayNames[new Date(appointment_date + 'T00:00:00').getDay()];
    if (!timings.days.includes(dayName) || !timings.slots.includes(slot_time)) {
      return res.status(400).json({ message: 'Invalid date/slot: Outside doctor working hours' });
    }

    // Check if patient already has another active appointment at the exact same date & time
    const [patientClash] = await pool.query(
      `SELECT id FROM appointments 
       WHERE patient_id = ? AND appointment_date = ? AND slot_time = ? AND status != 'CANCELLED'`,
      [patient_id, appointment_date, slot_time]
    );
    if (patientClash.length > 0) {
      return res.status(409).json({ message: 'You already have another appointment booked at this time' });
    }

    // Insert appointment (DB unique index also protects concurrent requests)
    try {
      const [result] = await pool.query(
        `INSERT INTO appointments (patient_id, doctor_id, appointment_date, slot_time, reason, status)
         VALUES (?, ?, ?, ?, ?, 'CONFIRMED')`,
        [patient_id, doctor_id, appointment_date, slot_time, reason || 'General Consultation']
      );
      res.status(201).json({ message: 'Appointment confirmed!', appointmentId: result.insertId });
    } catch (dbErr) {
      if (dbErr.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ message: 'Slot already booked' });
      }
      throw dbErr;
    }
  } catch (err) {
    next(err);
  }
});

// GET /api/appointments (Role-scoped list)
router.get('/', authenticate, async (req, res, next) => {
  try {
    let query = `
      SELECT a.*, 
             du.name AS doctor_name, d.specialization, d.consultation_fee,
             pu.name AS patient_name, p.age AS patient_age, p.gender AS patient_gender,
             pr.id AS prescription_id
      FROM appointments a
      JOIN doctors d ON a.doctor_id = d.id
      JOIN users du ON d.user_id = du.id
      JOIN patients p ON a.patient_id = p.id
      JOIN users pu ON p.user_id = pu.id
      LEFT JOIN prescriptions pr ON pr.appointment_id = a.id
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'PATIENT') {
      query += ` AND p.user_id = ?`;
      params.push(req.user.id);
    } else if (req.user.role === 'DOCTOR') {
      query += ` AND d.user_id = ?`;
      params.push(req.user.id);
    }

    query += ` ORDER BY a.appointment_date DESC, a.slot_time ASC`;
    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/appointments/:id/status (Cancel, Complete, No-Show)
router.patch('/:id/status', authenticate, authorizeRoles('PATIENT', 'DOCTOR', 'ADMIN'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['CANCELLED', 'COMPLETED', 'NO_SHOW'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const [rows] = await pool.query(
      `SELECT a.*, p.user_id AS patient_user_id, d.user_id AS doctor_user_id
       FROM appointments a
       JOIN patients p ON a.patient_id = p.id
       JOIN doctors d ON a.doctor_id = d.id
       WHERE a.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Appointment not found' });

    const appt = rows[0];
    if (appt.status === 'COMPLETED' && status === 'CANCELLED') {
      return res.status(400).json({ message: 'Cannot cancel a completed appointment' });
    }

    // Ownership checks
    if (req.user.role === 'PATIENT' && (appt.patient_user_id !== req.user.id || status !== 'CANCELLED')) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    if (req.user.role === 'DOCTOR' && appt.doctor_user_id !== req.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    await pool.query('UPDATE appointments SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: `Appointment marked as ${status}` });
  } catch (err) {
    next(err);
  }
});

module.exports = router;