const express = require('express');
const pool = require('../config/db');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const router = express.Router();

// POST /api/prescriptions (Doctor writes Rx)
router.post('/', authenticate, authorizeRoles('DOCTOR'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { appointment_id, notes, items } = req.body;
    if (!appointment_id || !items || items.length === 0) {
      return res.status(400).json({ message: 'Appointment ID and at least one medicine are required' });
    }

    const [appts] = await conn.query(
      `SELECT a.*, d.user_id AS doctor_user_id 
       FROM appointments a JOIN doctors d ON a.doctor_id = d.id 
       WHERE a.id = ?`,
      [appointment_id]
    );
    if (appts.length === 0) return res.status(404).json({ message: 'Appointment not found' });
    if (appts[0].doctor_user_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only write prescriptions for your own patients' });
    }

    await conn.beginTransaction();

    const [rxResult] = await conn.query(
      'INSERT INTO prescriptions (appointment_id, doctor_id, patient_id, notes) VALUES (?, ?, ?, ?)',
      [appointment_id, appts[0].doctor_id, appts[0].patient_id, notes || '']
    );
    const prescriptionId = rxResult.insertId;

    for (const item of items) {
      await conn.query(
        `INSERT INTO prescription_items (prescription_id, medicine_id, dose, frequency, duration, quantity)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [prescriptionId, item.medicine_id, item.dose, item.frequency, item.duration, item.quantity || 1]
      );
    }

    await conn.query("UPDATE appointments SET status = 'COMPLETED' WHERE id = ?", [appointment_id]);
    await conn.commit();

    res.status(201).json({ message: 'Prescription saved', prescriptionId });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Prescription already exists for this appointment' });
    }
    next(err);
  } finally {
    conn.release();
  }
});

// GET /api/prescriptions (Scoped by role)
router.get('/', authenticate, async (req, res, next) => {
  try {
    let query = `
      SELECT pr.*, a.appointment_date, a.reason,
             du.name AS doctor_name, d.specialization, d.qualifications,
             pu.name AS patient_name, p.age AS patient_age, p.gender AS patient_gender
      FROM prescriptions pr
      JOIN appointments a ON pr.appointment_id = a.id
      JOIN doctors d ON pr.doctor_id = d.id
      JOIN users du ON d.user_id = du.id
      JOIN patients p ON pr.patient_id = p.id
      JOIN users pu ON p.user_id = pu.id
      WHERE 1=1
    `;
    const params = [];

    if (req.user.role === 'PATIENT') {
      query += ' AND p.user_id = ?';
      params.push(req.user.id);
    } else if (req.user.role === 'DOCTOR') {
      query += ' AND d.user_id = ?';
      params.push(req.user.id);
    }

    query += ' ORDER BY pr.created_at DESC';
    const [prescriptions] = await pool.query(query, params);

    for (const rx of prescriptions) {
      const [items] = await pool.query(
        `SELECT pi.*, m.name AS medicine_name, m.price, m.stock, m.expiry_date 
         FROM prescription_items pi JOIN medicines m ON pi.medicine_id = m.id 
         WHERE pi.prescription_id = ?`,
        [rx.id]
      );
      rx.items = items;
    }

    res.json(prescriptions);
  } catch (err) {
    next(err);
  }
});

module.exports = router;