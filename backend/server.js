const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const prescriptionRoutes = require('./routes/prescriptionRoutes');
const pharmacyRoutes = require('./routes/pharmacyRoutes');
const labRoutes = require('./routes/labRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/prescriptions', prescriptionRoutes);
app.use('/api/pharmacy', pharmacyRoutes);
app.use('/api/labs', labRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'OK', timestamp: new Date().toISOString() }));

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({
    message: err.message || 'Internal Server Error',
    status,
    timestamp: new Date().toISOString(),
  });
});

// Keep demo credentials in sync without changing passwords for other users.
async function syncDemoPasswords() {
  try {
    const demoAccounts = [
      { email: 'admin@medicare.in', role: 'ADMIN', password: 'admin123' },
      { email: 'dr.rao@medicare.in', role: 'DOCTOR', password: 'doctor123' },
      { email: 'priya@medicare.in', role: 'PATIENT', password: 'patient123' },
      { email: 'pharma@medicare.in', role: 'PHARMACIST', password: 'pharma123' },
    ];

    for (const account of demoAccounts) {
      const passwordHash = await bcrypt.hash(account.password, 10);
      await pool.query(
        'UPDATE users SET password_hash = ? WHERE email = ? AND role = ?',
        [passwordHash, account.email, account.role]
      );
    }
    console.log('Demo account passwords synced.');
  } catch (e) {
    console.error('Could not sync demo passwords (check DB connection):', e.message);
  }
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
  console.log(`MediCare Backend running on http://localhost:${PORT}`);
  await syncDemoPasswords();
});