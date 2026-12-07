const express = require('express');
const pool = require('../config/db');
const router = express.Router();

// Symptom-to-specialization helper map
const symptomMap = {
  fever: 'General Physician',
  cold: 'General Physician',
  cough: 'General Physician',
  heart: 'Cardiology',
  chest: 'Cardiology',
  bp: 'Cardiology',
  skin: 'Dermatology',
  rash: 'Dermatology',
  acne: 'Dermatology',
  child: 'Pediatrics',
  baby: 'Pediatrics',
  bone: 'Orthopedics',
  knee: 'Orthopedics',
  joint: 'Orthopedics',
  migraine: 'Neurology',
  headache: 'Neurology',
};

// GET /api/doctors (Search, Filter, Sort, Paginate)
router.get('/', async (req, res, next) => {
  try {
    const {
      search = '',
      specialization = '',
      minRating = 0,
      maxFee = 99999,
      sortBy = 'rating',
      order = 'DESC',
      page = 1,
      limit = 10,
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    let query = `
      SELECT d.*, u.name, u.email, u.phone 
      FROM doctors d 
      JOIN users u ON d.user_id = u.id 
      WHERE d.is_available = TRUE AND u.is_active = TRUE
    `;
    const params = [];

    if (search.trim()) {
      const lowerSearch = search.trim().toLowerCase();
      const mappedSpec = Object.entries(symptomMap).find(([k]) => lowerSearch.includes(k))?.[1];
      if (mappedSpec) {
        query += ` AND (LOWER(u.name) LIKE ? OR LOWER(d.specialization) LIKE ? OR LOWER(d.specialization) = LOWER(?))`;
        params.push(`%${lowerSearch}%`, `%${lowerSearch}%`, mappedSpec);
      } else {
        query += ` AND (LOWER(u.name) LIKE ? OR LOWER(d.specialization) LIKE ? OR LOWER(d.bio) LIKE ?)`;
        params.push(`%${lowerSearch}%`, `%${lowerSearch}%`, `%${lowerSearch}%`);
      }
    }

    if (specialization && specialization !== 'All') {
      query += ` AND LOWER(d.specialization) = LOWER(?)`;
      params.push(specialization);
    }

    query += ` AND d.rating >= ? AND d.consultation_fee <= ?`;
    params.push(parseFloat(minRating), parseFloat(maxFee));

    const validSortColumns = {
      rating: 'd.rating',
      fees: 'd.consultation_fee',
      experience: 'd.experience_years',
    };
    const sortCol = validSortColumns[sortBy] || 'd.rating';
    const sortDir = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    query += ` ORDER BY ${sortCol} ${sortDir} LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), offset);

    const [doctors] = await pool.query(query, params);
    res.json({ doctors, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    next(err);
  }
});

// GET /api/doctors/:id (Doctor Profile)
router.get('/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT d.*, u.name, u.email, u.phone 
       FROM doctors d JOIN users u ON d.user_id = u.id 
       WHERE d.id = ? AND d.is_available = TRUE AND u.is_active = TRUE`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Doctor not found or unavailable' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// GET /api/doctors/:id/slots?date=YYYY-MM-DD (Live Slot Availability)
router.get('/:id/slots', async (req, res, next) => {
  try {
    const { date } = req.query;
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: 'A valid date in YYYY-MM-DD format is required' });
    }

    const [year, month, day] = date.split('-').map(Number);
    const calendarDate = new Date(Date.UTC(year, month - 1, day));
    if (
      calendarDate.getUTCFullYear() !== year ||
      calendarDate.getUTCMonth() !== month - 1 ||
      calendarDate.getUTCDate() !== day
    ) {
      return res.status(400).json({ message: 'A valid date in YYYY-MM-DD format is required' });
    }

    const [doctors] = await pool.query(
      `SELECT d.* FROM doctors d
       JOIN users u ON u.id = d.user_id
       WHERE d.id = ? AND d.is_available = TRUE AND u.is_active = TRUE`,
      [req.params.id]
    );
    if (doctors.length === 0) return res.status(404).json({ message: 'Doctor not found' });

    const doctor = doctors[0];
    const timings = typeof doctor.timings === 'string' ? JSON.parse(doctor.timings) : doctor.timings;

    // Check day of week (Mon, Tue, etc.)
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const requestedDay = dayNames[new Date(date + 'T12:00:00').getDay()];
    if (!timings.days.includes(requestedDay)) {
      return res.json({ date, isWorkingDay: false, slots: [] });
    }

    // Fetch already booked slots for this doctor on this date
    const [bookedRows] = await pool.query(
      `SELECT slot_time FROM appointments 
       WHERE doctor_id = ? AND appointment_date = ? AND status != 'CANCELLED'`,
      [req.params.id, date]
    );
    const bookedSet = new Set(bookedRows.map((r) => r.slot_time));

    const slots = timings.slots.map((time) => ({
      time,
      isBooked: bookedSet.has(time),
    }));

    res.json({ date, isWorkingDay: true, slots });
  } catch (err) {
    next(err);
  }
});

module.exports = router;