const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const router = express.Router();

// GET /api/admin/dashboard (Live KPIs + Charts)
router.get('/dashboard', authenticate, authorizeRoles('ADMIN'), async (req, res, next) => {
  try {
    const [[{ totalPatients }]] = await pool.query('SELECT COUNT(*) AS totalPatients FROM patients');
    const [[{ totalDoctors }]] = await pool.query('SELECT COUNT(*) AS totalDoctors FROM doctors WHERE is_available = TRUE');
    const [[{ totalAppointments }]] = await pool.query('SELECT COUNT(*) AS totalAppointments FROM appointments');
    const [[{ todayAppointments }]] = await pool.query('SELECT COUNT(*) AS todayAppointments FROM appointments WHERE appointment_date = CURDATE()');

    const [[{ consultRev }]] = await pool.query(
      `SELECT COALESCE(SUM(d.consultation_fee), 0) AS consultRev 
       FROM appointments a JOIN doctors d ON a.doctor_id = d.id WHERE a.status = 'COMPLETED'`
    );
    const [[{ pharmaRev }]] = await pool.query(
      `SELECT COALESCE(SUM(total_amount), 0) AS pharmaRev FROM orders WHERE status != 'CANCELLED'`
    );

    const [deptStats] = await pool.query(
      `SELECT d.specialization AS name, COUNT(a.id) AS value 
       FROM doctors d LEFT JOIN appointments a ON d.id = a.doctor_id 
       GROUP BY d.specialization`
    );

    const [dailyStats] = await pool.query(
      `SELECT DATE_FORMAT(appointment_date, '%a') AS day, appointment_date, COUNT(*) AS count 
       FROM appointments 
       GROUP BY appointment_date, day 
       ORDER BY appointment_date DESC LIMIT 7`
    );

    const [lowStock] = await pool.query('SELECT * FROM medicines WHERE stock < 10 AND is_active = TRUE');

    res.json({
      kpis: {
        totalPatients,
        totalDoctors,
        totalAppointments,
        todayAppointments,
        totalRevenue: parseFloat(consultRev) + parseFloat(pharmaRev),
      },
      deptStats,
      dailyStats: dailyStats.reverse(),
      lowStock,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/users
router.get('/users', authenticate, authorizeRoles('ADMIN'), async (req, res, next) => {
  try {
    const [users] = await pool.query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.is_active,
              d.id AS doctor_id, d.specialization, d.consultation_fee, d.experience_years, d.is_available
       FROM users u
       LEFT JOIN doctors d ON u.id = d.user_id
       ORDER BY u.id ASC`
    );
    res.json(users);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:id/toggle (Activate / Deactivate user or doctor)
router.patch('/users/:id/toggle', authenticate, authorizeRoles('ADMIN'), async (req, res, next) => {
  try {
    await pool.query('UPDATE users SET is_active = NOT is_active WHERE id = ?', [req.params.id]);
    await pool.query('UPDATE doctors SET is_available = NOT is_available WHERE user_id = ?', [req.params.id]);
    res.json({ message: 'User status updated' });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/doctors (Admin adds new doctor)
router.post('/doctors', authenticate, authorizeRoles('ADMIN'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { name, email, password, phone, specialization, qualifications, experience_years, consultation_fee, bio } = req.body;
    await conn.beginTransaction();
    const hash = await bcrypt.hash(password || 'doctor123', 10);
    const [uRes] = await conn.query(
      'INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?)',
      [name, email, hash, phone, 'DOCTOR']
    );
    const defaultTimings = JSON.stringify({
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      slots: ['10:00:00', '10:30:00', '11:00:00', '14:00:00', '15:00:00'],
    });
    await conn.query(
      `INSERT INTO doctors (user_id, specialization, qualifications, experience_years, consultation_fee, bio, timings)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [uRes.insertId, specialization, qualifications, experience_years, consultation_fee, bio || '', defaultTimings]
    );
    await conn.commit();
    res.status(201).json({ message: 'Doctor added successfully' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

module.exports = router;