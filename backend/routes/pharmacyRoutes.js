const express = require('express');
const pool = require('../config/db');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const router = express.Router();

// GET /api/pharmacy/medicines
router.get('/medicines', authenticate, async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const [rows] = await pool.query(
      `SELECT * FROM medicines 
       WHERE is_active = TRUE AND (LOWER(name) LIKE ? OR LOWER(category) LIKE ?)
       ORDER BY name ASC`,
      [`%${search.toLowerCase()}%`, `%${search.toLowerCase()}%`]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/pharmacy/medicines (Pharmacist/Admin adds medicine)
router.post('/medicines', authenticate, authorizeRoles('PHARMACIST', 'ADMIN'), async (req, res, next) => {
  try {
    const { name, category, description, price, stock, expiry_date } = req.body;
    if (
      typeof name !== 'string' || !name.trim() ||
      typeof category !== 'string' || !category.trim() ||
      String(price).trim() === '' ||
      !Number.isFinite(Number(price)) || Number(price) < 0 ||
      String(stock).trim() === '' ||
      !Number.isInteger(Number(stock)) || Number(stock) < 0 ||
      !expiry_date
    ) {
      return res.status(400).json({ message: 'Valid name, category, price, stock, and expiry date required' });
    }
    const [result] = await pool.query(
      'INSERT INTO medicines (name, category, description, price, stock, expiry_date) VALUES (?, ?, ?, ?, ?, ?)',
      [name, category, description || '', price, stock, expiry_date]
    );
    res.status(201).json({ message: 'Medicine added', id: result.insertId });
  } catch (err) {
    next(err);
  }
});

// PUT /api/pharmacy/medicines/:id (Update stock/price)
router.put('/medicines/:id', authenticate, authorizeRoles('PHARMACIST', 'ADMIN'), async (req, res, next) => {
  try {
    const { name, category, price, stock, expiry_date } = req.body;
    if (
      typeof name !== 'string' || !name.trim() ||
      typeof category !== 'string' || !category.trim() ||
      String(price).trim() === '' ||
      !Number.isFinite(Number(price)) || Number(price) < 0 ||
      String(stock).trim() === '' ||
      !Number.isInteger(Number(stock)) || Number(stock) < 0 ||
      !expiry_date
    ) {
      return res.status(400).json({ message: 'Valid name, category, price, stock, and expiry date required' });
    }

    await pool.query(
      'UPDATE medicines SET name = ?, category = ?, price = ?, stock = ?, expiry_date = ? WHERE id = ?',
      [name.trim(), category.trim(), Number(price), Number(stock), expiry_date, req.params.id]
    );
    res.json({ message: 'Medicine updated' });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/pharmacy/medicines/:id (Soft delete)
router.delete('/medicines/:id', authenticate, authorizeRoles('PHARMACIST', 'ADMIN'), async (req, res, next) => {
  try {
    await pool.query('UPDATE medicines SET is_active = FALSE WHERE id = ?', [req.params.id]);
    res.json({ message: 'Medicine removed from catalog' });
  } catch (err) {
    next(err);
  }
});

// POST /api/pharmacy/orders (Patient places order -> decrements stock in transaction)
router.post('/orders', authenticate, authorizeRoles('PATIENT'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { items, prescription_id } = req.body; // items: [{ medicine_id, qty }]
    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      items.some((item) =>
        !item ||
        !Number.isInteger(Number(item.medicine_id)) ||
        Number(item.medicine_id) <= 0 ||
        !Number.isInteger(Number(item.qty)) ||
        Number(item.qty) <= 0
      )
    ) {
      return res.status(400).json({ message: 'Order must contain at least one medicine' });
    }

    const [patients] = await conn.query('SELECT id FROM patients WHERE user_id = ?', [req.user.id]);
    const patient_id = patients[0].id;

    await conn.beginTransaction();

    let total_amount = 0;
    const verifiedItems = [];
    const today = new Date().toISOString().split('T')[0];

    for (const item of items) {
      const [meds] = await conn.query('SELECT * FROM medicines WHERE id = ? FOR UPDATE', [item.medicine_id]);
      if (meds.length === 0 || !meds[0].is_active) {
        await conn.rollback();
        return res.status(404).json({ message: 'Medicine not found' });
      }
      const med = meds[0];

      if (med.expiry_date.toISOString().split('T')[0] < today) {
        await conn.rollback();
        return res.status(400).json({ message: `${med.name} is expired and cannot be ordered` });
      }
      if (med.stock === 0) {
        await conn.rollback();
        return res.status(400).json({ message: `${med.name} is out of stock` });
      }
      if (item.qty > med.stock) {
        await conn.rollback();
        return res.status(400).json({ message: `Only ${med.stock} left in stock for ${med.name}` });
      }

      total_amount += med.price * item.qty;
      verifiedItems.push({ medicine_id: med.id, qty: item.qty, price: med.price });

      // Decrement stock
      await conn.query('UPDATE medicines SET stock = stock - ? WHERE id = ?', [item.qty, med.id]);
    }

    const [orderResult] = await conn.query(
      'INSERT INTO orders (patient_id, prescription_id, total_amount, status) VALUES (?, ?, ?, ?)',
      [patient_id, prescription_id || null, total_amount, 'PENDING']
    );

    for (const vItem of verifiedItems) {
      await conn.query(
        'INSERT INTO order_items (order_id, medicine_id, qty, price) VALUES (?, ?, ?, ?)',
        [orderResult.insertId, vItem.medicine_id, vItem.qty, vItem.price]
      );
    }

    await conn.commit();
    res.status(201).json({ message: 'Medicine order placed successfully', orderId: orderResult.insertId });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// GET /api/pharmacy/orders
router.get('/orders', authenticate, async (req, res, next) => {
  try {
    let query = `
      SELECT o.*, u.name AS patient_name 
      FROM orders o
      JOIN patients p ON o.patient_id = p.id
      JOIN users u ON p.user_id = u.id
      WHERE 1=1
    `;
    const params = [];
    if (req.user.role === 'PATIENT') {
      query += ' AND p.user_id = ?';
      params.push(req.user.id);
    }
    query += ' ORDER BY o.created_at DESC';

    const [orders] = await pool.query(query, params);
    for (const order of orders) {
      const [items] = await pool.query(
        `SELECT oi.*, m.name AS medicine_name 
         FROM order_items oi JOIN medicines m ON oi.medicine_id = m.id 
         WHERE oi.order_id = ?`,
        [order.id]
      );
      order.items = items;
    }
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/pharmacy/orders/:id/status (Pharmacist delivers order)
router.patch('/orders/:id/status', authenticate, authorizeRoles('PHARMACIST', 'ADMIN'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['PENDING', 'DELIVERED', 'CANCELLED'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }

    const [orders] = await pool.query('SELECT id FROM orders WHERE id = ?', [req.params.id]);
    if (orders.length === 0) return res.status(404).json({ message: 'Order not found' });

    await pool.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: `Order updated to ${status}` });
  } catch (err) {
    next(err);
  }
});

module.exports = router;