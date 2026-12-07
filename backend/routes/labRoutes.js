const express = require('express');
const pool = require('../config/db');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const router = express.Router();

router.get('/tests', authenticate, async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM lab_tests ORDER BY name ASC');
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/bookings', authenticate, authorizeRoles('PATIENT'), async (req, res, next) => {
  try {
    const { lab_test_id, booking_date } = req.body;
    if (!lab_test_id || !booking_date) {
      return res.status(400).json({ message: 'Lab test and booking date are required' });
    }

    const [patients] = await pool.query('SELECT id FROM patients WHERE user_id = ?', [req.user.id]);
    if (patients.length === 0) return res.status(404).json({ message: 'Patient profile not found' });

    const [tests] = await pool.query('SELECT id FROM lab_tests WHERE id = ?', [lab_test_id]);
    if (tests.length === 0) return res.status(404).json({ message: 'Lab test not found' });

    const [result] = await pool.query(
      'INSERT INTO lab_bookings (patient_id, lab_test_id, booking_date, status) VALUES (?, ?, ?, ?)',
      [patients[0].id, lab_test_id, booking_date, 'BOOKED']
    );
    res.status(201).json({ message: 'Lab test booked', id: result.insertId });
  } catch (err) {
    next(err);
  }
});

router.get('/bookings', authenticate, async (req, res, next) => {
  try {
    let query = `
      SELECT lb.*, lt.name AS test_name, lt.price, lt.turnaround_hours, u.name AS patient_name
      FROM lab_bookings lb
      JOIN lab_tests lt ON lb.lab_test_id = lt.id
      JOIN patients p ON lb.patient_id = p.id
      JOIN users u ON p.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    if (req.user.role === 'PATIENT') {
      query += ' AND p.user_id = ?';
      params.push(req.user.id);
    }
    query += ' ORDER BY lb.booking_date DESC';
    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.patch('/bookings/:id/status', authenticate, authorizeRoles('ADMIN', 'DOCTOR'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['BOOKED', 'SAMPLE_COLLECTED', 'REPORT_READY'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid lab booking status' });
    }

    const [bookings] = await pool.query('SELECT id FROM lab_bookings WHERE id = ?', [req.params.id]);
    if (bookings.length === 0) return res.status(404).json({ message: 'Lab booking not found' });

    const report_url = status === 'REPORT_READY' ? '/reports/generated_lab_report.pdf' : null;
    await pool.query('UPDATE lab_bookings SET status = ?, report_url = COALESCE(?, report_url) WHERE id = ?', [
      status,
      report_url,
      req.params.id,
    ]);
    res.json({ message: 'Lab booking status updated' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;