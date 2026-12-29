require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'fuah_makeup_secret_key_2026';

// Ensure upload directory exists
const UPLOAD_DIR = path.join(__dirname, 'uploads-fuah-makeup');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Middleware
app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*',
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads-fuah-makeup', express.static(UPLOAD_DIR));

// MySQL Connection Pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'fuah_makeup_rental',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
});

// Multer Secure Upload Configuration
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `gown-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (_req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Format gambar harus JPG, JPEG, PNG, atau WEBP'));
    }
  },
});

// Helpers
const sanitizeString = (val) => (typeof val === 'string' ? val.trim() : '');

const parsePagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const rawLimit = parseInt(query.limit, 10) || 10;
  const limit = Math.min(100, Math.max(1, rawLimit));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};

const removeUploadedFile = (imageUrl) => {
  if (!imageUrl || !imageUrl.startsWith('/uploads-fuah-makeup/')) return;
  const filename = path.basename(imageUrl);
  const fullPath = path.join(UPLOAD_DIR, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => { });
  }
};

// Auth Middleware
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Token autentikasi tidak ditemukan' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Sesi berakhir atau token tidak valid' });
  }
};

// ==========================================
// HEALTH CHECK
// ==========================================
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ success: true, message: 'Fuah Makeup API is running', database: 'connected' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Database connection error', error: err.message });
  }
});

// ==========================================
// AUTH ROUTES
// ==========================================
app.post('/api/auth/login', async (req, res) => {
  try {
    const email = sanitizeString(req.body.email).toLowerCase();
    const password = req.body.password || '';

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email dan password wajib diisi' });
    }

    const [rows] = await pool.query('SELECT id, name, email, password, role FROM users WHERE email = ? LIMIT 1', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Email atau password salah' });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Email atau password salah' });
    }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, {
      expiresIn: '7d',
    });

    res.json({
      success: true,
      message: 'Login berhasil',
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal melakukan login', error: err.message });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const name = sanitizeString(req.body.name);
    const email = sanitizeString(req.body.email).toLowerCase();
    const password = req.body.password || '';

    if (!name || !email || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Nama, email, dan password minimal 6 karakter wajib diisi',
      });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Email sudah terdaftar' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await pool.query('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [
      name,
      email,
      hashed,
      'staff',
    ]);

    res.status(201).json({
      success: true,
      message: 'Registrasi berhasil',
      data: { id: result.insertId, name, email, role: 'staff' },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal registrasi', error: err.message });
  }
});

app.get('/api/auth/profile', authenticate, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name, email, role, created_at FROM users WHERE id = ? LIMIT 1', [
      req.user.id,
    ]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal mengambil profil', error: err.message });
  }
});

// ==========================================
// DASHBOARD SUMMARY
// ==========================================
app.get('/api/dashboard/summary', authenticate, async (req, res) => {
  try {
    const targetDate = sanitizeString(req.query.date) || new Date().toISOString().slice(0, 10);

    const [[gownStats]] = await pool.query(
      'SELECT COUNT(*) AS total_gowns, SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS active_gowns FROM gowns'
    );

    const [[bookedToday]] = await pool.query(
      `SELECT COUNT(DISTINCT gown_id) AS booked_count
       FROM bookings
       WHERE rental_date = ? AND booking_status != 'batal'`,
      [targetDate]
    );

    const [[monthStats]] = await pool.query(
      `SELECT
        COUNT(*) AS total_bookings_month,
        COALESCE(SUM(CASE WHEN booking_status != 'batal' THEN total_price ELSE 0 END), 0) AS revenue_month,
        COALESCE(SUM(CASE WHEN booking_status != 'batal' THEN dp_amount ELSE 0 END), 0) AS dp_collected_month
       FROM bookings
       WHERE YEAR(rental_date) = YEAR(?) AND MONTH(rental_date) = MONTH(?)`,
      [targetDate, targetDate]
    );

    const [upcomingBookings] = await pool.query(
      `SELECT b.id, b.booking_code, b.customer_name, b.customer_phone, b.rental_date, b.total_price, b.payment_status, b.booking_status,
              g.name AS gown_name, g.code AS gown_code, g.image_url AS gown_image
       FROM bookings b
       JOIN gowns g ON g.id = b.gown_id
       WHERE b.rental_date >= ? AND b.booking_status IN ('booked', 'diambil')
       ORDER BY b.rental_date ASC, b.id DESC
       LIMIT 8`,
      [targetDate]
    );

    const activeGowns = Number(gownStats.active_gowns || 0);
    const bookedCount = Number(bookedToday.booked_count || 0);

    res.json({
      success: true,
      data: {
        date: targetDate,
        total_gowns: Number(gownStats.total_gowns || 0),
        active_gowns: activeGowns,
        booked_on_date: bookedCount,
        ready_on_date: Math.max(0, activeGowns - bookedCount),
        total_bookings_month: Number(monthStats.total_bookings_month || 0),
        revenue_month: Number(monthStats.revenue_month || 0),
        dp_collected_month: Number(monthStats.dp_collected_month || 0),
        upcoming_bookings: upcomingBookings,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat ringkasan dashboard', error: err.message });
  }
});

// ==========================================
// GOWNS ROUTES (Supports Date Availability for POS!)
// ==========================================
app.get('/api/gowns', authenticate, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = sanitizeString(req.query.search);
    const category = sanitizeString(req.query.category);
    const itemType = sanitizeString(req.query.item_type);
    const tier = sanitizeString(req.query.tier);
    const date = sanitizeString(req.query.date); // YYYY-MM-DD for POS availability check
    const availability = sanitizeString(req.query.availability); // 'ready' | 'booked' | ''
    const includeInactive = req.query.includeInactive === 'true';

    const allowedSort = {
      name: 'g.name',
      code: 'g.code',
      rental_price: 'g.rental_price',
      category: 'g.category',
      created_at: 'g.created_at',
    };
    const sortBy = allowedSort[req.query.sortBy] || 'g.id';
    const sortOrder = req.query.sortOrder === 'asc' ? 'ASC' : 'DESC';

    const conditions = [];
    const params = [];

    if (!includeInactive) {
      conditions.push('g.is_active = 1');
    }

    if (search) {
      conditions.push('(g.name LIKE ? OR g.code LIKE ? OR g.color LIKE ? OR g.category LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }

    if (category && category !== 'all') {
      conditions.push('g.category = ?');
      params.push(category);
    }

    if (itemType && itemType !== 'all') {
      conditions.push('g.item_type = ?');
      params.push(itemType);
    }

    if (tier && tier !== 'all') {
      conditions.push('g.tier = ?');
      params.push(tier);
    }

    if (date && availability === 'ready') {
      conditions.push(
        `NOT EXISTS (SELECT 1 FROM bookings b2 WHERE b2.gown_id = g.id AND b2.rental_date = ? AND b2.booking_status != 'batal')`
      );
      params.push(date);
    } else if (date && availability === 'booked') {
      conditions.push(
        `EXISTS (SELECT 1 FROM bookings b2 WHERE b2.gown_id = g.id AND b2.rental_date = ? AND b2.booking_status != 'batal')`
      );
      params.push(date);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM gowns g ${whereClause}`, params);
    const total = Number(countRows[0].total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    let selectQuery = `SELECT g.*`;
    const queryParams = [];

    if (date) {
      selectQuery += `,
        b.id AS booking_id,
        b.booking_code,
        b.customer_name AS booked_by,
        b.customer_phone AS booked_phone,
        b.booking_status,
        b.payment_status,
        CASE WHEN b.id IS NOT NULL THEN 1 ELSE 0 END AS is_booked`;
      queryParams.push(date);
    } else {
      selectQuery += `, 0 AS is_booked`;
    }

    selectQuery += ` FROM gowns g`;
    if (date) {
      selectQuery += ` LEFT JOIN bookings b ON b.gown_id = g.id AND b.rental_date = ? AND b.booking_status != 'batal'`;
    }

    selectQuery += ` ${whereClause} ORDER BY ${sortBy} ${sortOrder} LIMIT ? OFFSET ?`;

    const [rows] = await pool.query(selectQuery, [...queryParams, ...params, limit, offset]);

    const formatted = rows.map((row) => ({
      ...row,
      is_booked: Boolean(row.is_booked),
      rental_price: Number(row.rental_price),
      deposit_price: Number(row.deposit_price),
    }));

    res.json({
      success: true,
      data: formatted,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat data gaun', error: err.message });
  }
});

app.get('/api/gowns/categories', authenticate, async (req, res) => {
  try {
    const itemType = sanitizeString(req.query.item_type);
    const catQuery =
      itemType && itemType !== 'all'
        ? pool.query('SELECT name FROM categories WHERE item_type = ? ORDER BY name ASC', [itemType])
        : pool.query('SELECT name FROM categories ORDER BY name ASC');
    const gownQuery =
      itemType && itemType !== 'all'
        ? pool.query('SELECT DISTINCT category FROM gowns WHERE item_type = ? ORDER BY category ASC', [itemType])
        : pool.query('SELECT DISTINCT category FROM gowns ORDER BY category ASC');

    const [[catRows], [gownRows]] = await Promise.all([catQuery, gownQuery]);
    const merged = Array.from(
      new Set([...catRows.map((r) => r.name), ...gownRows.map((r) => r.category).filter(Boolean)])
    ).sort();
    res.json({
      success: true,
      data: merged,
      pagination: { page: 1, limit: merged.length || 10, total: merged.length, totalPages: 1 },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat kategori', error: err.message });
  }
});

app.get('/api/gowns/:id', authenticate, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM gowns WHERE id = ? LIMIT 1', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Gaun tidak ditemukan' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat detail gaun', error: err.message });
  }
});

app.post('/api/gowns', authenticate, upload.single('image'), async (req, res) => {
  try {
    const code = sanitizeString(req.body.code).toUpperCase();
    const name = sanitizeString(req.body.name);
    const item_type = sanitizeString(req.body.item_type) || 'baju_pengantin';
    const category = sanitizeString(req.body.category) || 'Wedding';
    const tier = ['Premium', 'Reguler'].includes(req.body.tier) ? req.body.tier : 'Reguler';
    const size = sanitizeString(req.body.size) || 'All Size';
    const color = sanitizeString(req.body.color);
    const rental_price = Number(req.body.rental_price) || 0;
    const deposit_price = Number(req.body.deposit_price) || 0;
    const description = sanitizeString(req.body.description);
    const is_active = req.body.is_active === 'false' || req.body.is_active === '0' ? 0 : 1;

    if (!code || !name) {
      if (req.file) removeUploadedFile(`/uploads-fuah-makeup/${req.file.filename}`);
      return res.status(400).json({
        success: false,
        message: 'Kode gaun dan nama gaun wajib diisi',
      });
    }

    const [dup] = await pool.query('SELECT id FROM gowns WHERE code = ? LIMIT 1', [code]);
    if (dup.length > 0) {
      if (req.file) removeUploadedFile(`/uploads-fuah-makeup/${req.file.filename}`);
      return res.status(409).json({ success: false, message: `Kode gaun ${code} sudah digunakan` });
    }

    const image_url = req.file
      ? `/uploads-fuah-makeup/${req.file.filename}`
      : sanitizeString(req.body.image_url) || null;

    const [result] = await pool.query(
      `INSERT INTO gowns (item_type, code, name, category, tier, size, color, rental_price, deposit_price, image_url, description, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [item_type, code, name, category, tier, size, color, rental_price, deposit_price, image_url, description, is_active]
    );

    const [created] = await pool.query('SELECT * FROM gowns WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, message: 'Gaun berhasil ditambahkan', data: created[0] });
  } catch (err) {
    if (req.file) removeUploadedFile(`/uploads-fuah-makeup/${req.file.filename}`);
    res.status(500).json({ success: false, message: 'Gagal menambahkan gaun', error: err.message });
  }
});

app.put('/api/gowns/:id', authenticate, upload.single('image'), async (req, res) => {
  try {
    const id = req.params.id;
    const [existingRows] = await pool.query('SELECT * FROM gowns WHERE id = ? LIMIT 1', [id]);
    if (existingRows.length === 0) {
      if (req.file) removeUploadedFile(`/uploads-fuah-makeup/${req.file.filename}`);
      return res.status(404).json({ success: false, message: 'Gaun tidak ditemukan' });
    }
    const existing = existingRows[0];

    const code = sanitizeString(req.body.code || existing.code).toUpperCase();
    const name = sanitizeString(req.body.name || existing.name);
    const item_type = sanitizeString(req.body.item_type || existing.item_type) || 'baju_pengantin';
    const category = sanitizeString(req.body.category || existing.category);
    const tier = ['Premium', 'Reguler'].includes(req.body.tier) ? req.body.tier : existing.tier || 'Reguler';
    const size = sanitizeString(req.body.size || existing.size);
    const color = req.body.color !== undefined ? sanitizeString(req.body.color) : existing.color;
    const rental_price = req.body.rental_price !== undefined ? Number(req.body.rental_price) : Number(existing.rental_price);
    const deposit_price =
      req.body.deposit_price !== undefined ? Number(req.body.deposit_price) : Number(existing.deposit_price);
    const description =
      req.body.description !== undefined ? sanitizeString(req.body.description) : existing.description;
    const is_active =
      req.body.is_active !== undefined
        ? req.body.is_active === 'false' || req.body.is_active === '0' || req.body.is_active === false
          ? 0
          : 1
        : existing.is_active;

    if (!code || !name) {
      if (req.file) removeUploadedFile(`/uploads-fuah-makeup/${req.file.filename}`);
      return res.status(400).json({ success: false, message: 'Kode dan nama gaun wajib diisi' });
    }

    const [dup] = await pool.query('SELECT id FROM gowns WHERE code = ? AND id != ? LIMIT 1', [code, id]);
    if (dup.length > 0) {
      if (req.file) removeUploadedFile(`/uploads-fuah-makeup/${req.file.filename}`);
      return res.status(409).json({ success: false, message: `Kode gaun ${code} sudah digunakan gaun lain` });
    }

    let image_url = existing.image_url;
    if (req.file) {
      removeUploadedFile(existing.image_url);
      image_url = `/uploads-fuah-makeup/${req.file.filename}`;
    } else if (req.body.image_url !== undefined && sanitizeString(req.body.image_url) !== '') {
      image_url = sanitizeString(req.body.image_url);
    }

    await pool.query(
      `UPDATE gowns
       SET item_type = ?, code = ?, name = ?, category = ?, tier = ?, size = ?, color = ?, rental_price = ?, deposit_price = ?, image_url = ?, description = ?, is_active = ?
       WHERE id = ?`,
      [item_type, code, name, category, tier, size, color, rental_price, deposit_price, image_url, description, is_active, id]
    );

    const [updated] = await pool.query('SELECT * FROM gowns WHERE id = ?', [id]);
    res.json({ success: true, message: 'Data gaun berhasil diperbarui', data: updated[0] });
  } catch (err) {
    if (req.file) removeUploadedFile(`/uploads-fuah-makeup/${req.file.filename}`);
    res.status(500).json({ success: false, message: 'Gagal memperbarui gaun', error: err.message });
  }
});

app.delete('/api/gowns/:id', authenticate, async (req, res) => {
  try {
    const id = req.params.id;
    const [existingRows] = await pool.query('SELECT * FROM gowns WHERE id = ? LIMIT 1', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Gaun tidak ditemukan' });
    }

    const [activeBookings] = await pool.query(
      `SELECT COUNT(*) AS cnt FROM bookings WHERE gown_id = ? AND booking_status IN ('booked', 'diambil')`,
      [id]
    );
    if (activeBookings[0].cnt > 0) {
      return res.status(400).json({
        success: false,
        message: 'Gaun tidak dapat dihapus karena masih memiliki booking aktif',
      });
    }

    const [anyBookings] = await pool.query('SELECT COUNT(*) AS cnt FROM bookings WHERE gown_id = ?', [id]);
    if (anyBookings[0].cnt > 0) {
      // Soft deactivate if historical bookings exist
      await pool.query('UPDATE gowns SET is_active = 0 WHERE id = ?', [id]);
      return res.json({
        success: true,
        message: 'Gaun dinonaktifkan karena memiliki riwayat transaksi sebelumnya',
      });
    }

    removeUploadedFile(existingRows[0].image_url);
    await pool.query('DELETE FROM gowns WHERE id = ?', [id]);
    res.json({ success: true, message: 'Gaun berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus gaun', error: err.message });
  }
});

// ==========================================
// BOOKINGS ROUTES
// ==========================================
app.get('/api/bookings', authenticate, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = sanitizeString(req.query.search);
    const status = sanitizeString(req.query.status);
    const paymentStatus = sanitizeString(req.query.payment_status);
    const date = sanitizeString(req.query.date);

    const allowedSort = {
      rental_date: 'b.rental_date',
      booking_code: 'b.booking_code',
      customer_name: 'b.customer_name',
      total_price: 'b.total_price',
      created_at: 'b.created_at',
    };
    const sortBy = allowedSort[req.query.sortBy] || 'b.rental_date';
    const sortOrder = req.query.sortOrder === 'asc' ? 'ASC' : 'DESC';

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(b.booking_code LIKE ? OR b.customer_name LIKE ? OR b.customer_phone LIKE ? OR g.name LIKE ? OR g.code LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term, term, term);
    }

    if (status && status !== 'all') {
      conditions.push('b.booking_status = ?');
      params.push(status);
    }

    if (paymentStatus && paymentStatus !== 'all') {
      conditions.push('b.payment_status = ?');
      params.push(paymentStatus);
    }

    if (date) {
      conditions.push('b.rental_date = ?');
      params.push(date);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM bookings b JOIN gowns g ON g.id = b.gown_id ${whereClause}`,
      params
    );
    const total = Number(countRows[0].total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const [rows] = await pool.query(
      `SELECT b.*, g.name AS gown_name, g.code AS gown_code, g.category AS gown_category, g.size AS gown_size, g.image_url AS gown_image
       FROM bookings b
       JOIN gowns g ON g.id = b.gown_id
       ${whereClause}
       ORDER BY ${sortBy} ${sortOrder}, b.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const formatted = rows.map((r) => ({
      ...r,
      total_price: Number(r.total_price),
      dp_amount: Number(r.dp_amount),
    }));

    res.json({
      success: true,
      data: formatted,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat data booking', error: err.message });
  }
});

app.post('/api/bookings/batch', authenticate, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    const customer_name = sanitizeString(req.body.customer_name);
    const customer_phone = sanitizeString(req.body.customer_phone);
    const rental_date = sanitizeString(req.body.rental_date);
    const return_date = sanitizeString(req.body.return_date) || null;
    const totalDp = Number(req.body.dp_amount) || 0;
    const booking_status = ['booked', 'diambil'].includes(req.body.booking_status)
      ? req.body.booking_status
      : 'booked';
    const payment_status_input = sanitizeString(req.body.payment_status);
    const notes = sanitizeString(req.body.notes);

    if (items.length === 0 || !customer_name || !customer_phone || !rental_date) {
      conn.release();
      return res.status(400).json({
        success: false,
        message: 'Minimal 1 gaun, nama penyewa, nomor HP/WA, dan tanggal sewa wajib diisi',
      });
    }

    await conn.beginTransaction();

    const manualPackagePrice =
      req.body.total_price !== undefined ? Math.max(0, Number(req.body.total_price) || 0) : null;
    const perItemEqual = manualPackagePrice !== null ? Math.floor(manualPackagePrice / items.length) : 0;
    let priceRemainder = manualPackagePrice !== null ? manualPackagePrice - perItemEqual * items.length : 0;

    const totalCartPrice =
      manualPackagePrice !== null
        ? manualPackagePrice
        : items.reduce((sum, it) => sum + (Number(it.rental_price) || 0), 0);

    let remainingDp = totalDp;
    const createdBookings = [];
    const dateCompact = rental_date.replace(/-/g, '');

    for (let i = 0; i < items.length; i += 1) {
      const gown_id = Number(items[i].gown_id);
      const [gownRows] = await conn.query('SELECT * FROM gowns WHERE id = ? AND is_active = 1 LIMIT 1', [gown_id]);
      if (gownRows.length === 0) {
        await conn.rollback();
        conn.release();
        return res.status(404).json({ success: false, message: 'Salah satu gaun tidak ditemukan atau tidak aktif' });
      }
      const gown = gownRows[0];

      const [conflict] = await conn.query(
        `SELECT id, booking_code, customer_name FROM bookings
         WHERE gown_id = ? AND rental_date = ? AND booking_status != 'batal'
         LIMIT 1`,
        [gown_id, rental_date]
      );
      if (conflict.length > 0) {
        await conn.rollback();
        conn.release();
        return res.status(409).json({
          success: false,
          message: `Gaun "${gown.name}" sudah terbooking pada ${rental_date} atas nama ${conflict[0].customer_name}`,
        });
      }

      let itemPrice = Number(gown.rental_price) || 0;
      if (manualPackagePrice !== null) {
        itemPrice = perItemEqual + (i === 0 ? priceRemainder : 0);
      }

      let itemDp = 0;
      if (payment_status_input === 'lunas') {
        itemDp = itemPrice;
      } else if (i === items.length - 1) {
        itemDp = Math.max(0, remainingDp);
      } else if (totalCartPrice > 0) {
        itemDp = Math.min(itemPrice, Math.round((itemPrice / totalCartPrice) * totalDp));
      }
      remainingDp = Math.max(0, remainingDp - itemDp);

      const itemPaymentStatus = ['belum_lunas', 'dp', 'lunas'].includes(payment_status_input)
        ? payment_status_input
        : itemDp >= itemPrice
        ? 'lunas'
        : itemDp > 0
        ? 'dp'
        : 'belum_lunas';

      const booking_code = `BK-${dateCompact}-${Math.floor(100 + Math.random() * 900)}`;

      const [result] = await conn.query(
        `INSERT INTO bookings (booking_code, gown_id, customer_name, customer_phone, rental_date, return_date, total_price, dp_amount, payment_status, booking_status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          booking_code,
          gown_id,
          customer_name,
          customer_phone,
          rental_date,
          return_date,
          itemPrice,
          itemDp,
          itemPaymentStatus,
          booking_status,
          notes,
        ]
      );
      createdBookings.push({ id: result.insertId, booking_code, gown_name: gown.name });
    }

    await conn.commit();
    conn.release();
    res.status(201).json({
      success: true,
      message: `${createdBookings.length} booking gaun berhasil disimpan`,
      data: createdBookings,
    });
  } catch (err) {
    try {
      await conn.rollback();
    } catch {
      // ignore
    }
    conn.release();
    res.status(500).json({ success: false, message: 'Gagal menyimpan booking', error: err.message });
  }
});

app.post('/api/bookings/batch', authenticate, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    const customer_name = sanitizeString(req.body.customer_name);
    const customer_phone = sanitizeString(req.body.customer_phone);
    const rental_date = sanitizeString(req.body.rental_date);
    const return_date = sanitizeString(req.body.return_date) || null;
    const totalDp = Number(req.body.dp_amount) || 0;
    const booking_status = ['booked', 'diambil'].includes(req.body.booking_status)
      ? req.body.booking_status
      : 'booked';
    const payment_status_input = sanitizeString(req.body.payment_status);
    const notes = sanitizeString(req.body.notes);

    if (items.length === 0 || !customer_name || !customer_phone || !rental_date) {
      conn.release();
      return res.status(400).json({
        success: false,
        message: 'Minimal 1 gaun, nama penyewa, nomor HP/WA, dan tanggal sewa wajib diisi',
      });
    }

    await conn.beginTransaction();

    const manualPackagePrice =
      req.body.total_price !== undefined ? Math.max(0, Number(req.body.total_price) || 0) : null;
    const perItemEqual = manualPackagePrice !== null ? Math.floor(manualPackagePrice / items.length) : 0;
    let priceRemainder = manualPackagePrice !== null ? manualPackagePrice - perItemEqual * items.length : 0;

    const totalCartPrice =
      manualPackagePrice !== null
        ? manualPackagePrice
        : items.reduce((sum, it) => sum + (Number(it.rental_price) || 0), 0);

    let remainingDp = totalDp;
    const createdBookings = [];
    const dateCompact = rental_date.replace(/-/g, '');

    for (let i = 0; i < items.length; i += 1) {
      const gown_id = Number(items[i].gown_id);
      const [gownRows] = await conn.query('SELECT * FROM gowns WHERE id = ? AND is_active = 1 LIMIT 1', [gown_id]);
      if (gownRows.length === 0) {
        await conn.rollback();
        conn.release();
        return res.status(404).json({ success: false, message: 'Salah satu gaun tidak ditemukan atau tidak aktif' });
      }
      const gown = gownRows[0];

      const [conflict] = await conn.query(
        `SELECT id, booking_code, customer_name FROM bookings
         WHERE gown_id = ? AND rental_date = ? AND booking_status != 'batal'
         LIMIT 1`,
        [gown_id, rental_date]
      );
      if (conflict.length > 0) {
        await conn.rollback();
        conn.release();
        return res.status(409).json({
          success: false,
          message: `Gaun "${gown.name}" sudah terbooking pada ${rental_date} atas nama ${conflict[0].customer_name}`,
        });
      }

      let itemPrice = Number(gown.rental_price) || 0;
      if (manualPackagePrice !== null) {
        itemPrice = perItemEqual + (i === 0 ? priceRemainder : 0);
      }

      let itemDp = 0;
      if (payment_status_input === 'lunas') {
        itemDp = itemPrice;
      } else if (i === items.length - 1) {
        itemDp = Math.max(0, remainingDp);
      } else if (totalCartPrice > 0) {
        itemDp = Math.min(itemPrice, Math.round((itemPrice / totalCartPrice) * totalDp));
      }
      remainingDp = Math.max(0, remainingDp - itemDp);

      const itemPaymentStatus = ['belum_lunas', 'dp', 'lunas'].includes(payment_status_input)
        ? payment_status_input
        : itemDp >= itemPrice
          ? 'lunas'
          : itemDp > 0
            ? 'dp'
            : 'belum_lunas';

      const booking_code = `BK-${dateCompact}-${Math.floor(100 + Math.random() * 900)}`;

      const [result] = await conn.query(
        `INSERT INTO bookings (booking_code, gown_id, customer_name, customer_phone, rental_date, return_date, total_price, dp_amount, payment_status, booking_status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          booking_code,
          gown_id,
          customer_name,
          customer_phone,
          rental_date,
          return_date,
          itemPrice,
          itemDp,
          itemPaymentStatus,
          booking_status,
          notes,
        ]
      );
      createdBookings.push({ id: result.insertId, booking_code, gown_name: gown.name });
    }

    await conn.commit();
    conn.release();
    res.status(201).json({
      success: true,
      message: `${createdBookings.length} booking gaun berhasil disimpan`,
      data: createdBookings,
    });
  } catch (err) {
    try {
      await conn.rollback();
    } catch {
      // ignore
    }
    conn.release();
    res.status(500).json({ success: false, message: 'Gagal menyimpan booking', error: err.message });
  }
});

app.post('/api/bookings', authenticate, async (req, res) => {
  try {
    const gown_id = Number(req.body.gown_id);
    const customer_name = sanitizeString(req.body.customer_name);
    const customer_phone = sanitizeString(req.body.customer_phone);
    const rental_date = sanitizeString(req.body.rental_date);
    const return_date = sanitizeString(req.body.return_date) || null;
    const dp_amount = Number(req.body.dp_amount) || 0;
    const notes = sanitizeString(req.body.notes);

    if (!gown_id || !customer_name || !customer_phone || !rental_date) {
      return res.status(400).json({
        success: false,
        message: 'Gaun, nama penyewa, nomor HP/WA, dan tanggal sewa wajib diisi',
      });
    }

    const [gownRows] = await pool.query('SELECT * FROM gowns WHERE id = ? AND is_active = 1 LIMIT 1', [gown_id]);
    if (gownRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Gaun tidak ditemukan atau tidak aktif' });
    }
    const gown = gownRows[0];

    // Prevent double booking on the same rental_date
    const [conflict] = await pool.query(
      `SELECT id, booking_code, customer_name FROM bookings
       WHERE gown_id = ? AND rental_date = ? AND booking_status != 'batal'
       LIMIT 1`,
      [gown_id, rental_date]
    );
    if (conflict.length > 0) {
      return res.status(409).json({
        success: false,
        message: `Gaun sudah terbooking pada tanggal ${rental_date} atas nama ${conflict[0].customer_name} (${conflict[0].booking_code})`,
      });
    }

    const total_price = req.body.total_price !== undefined ? Number(req.body.total_price) : Number(gown.rental_price);
    let payment_status = sanitizeString(req.body.payment_status);
    if (!['belum_lunas', 'dp', 'lunas'].includes(payment_status)) {
      if (dp_amount >= total_price && total_price > 0) payment_status = 'lunas';
      else if (dp_amount > 0) payment_status = 'dp';
      else payment_status = 'belum_lunas';
    }

    const dateCompact = rental_date.replace(/-/g, '');
    const booking_code = `BK-${dateCompact}-${Math.floor(100 + Math.random() * 900)}`;

    const [result] = await pool.query(
      `INSERT INTO bookings (booking_code, gown_id, customer_name, customer_phone, rental_date, return_date, total_price, dp_amount, payment_status, booking_status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'booked', ?)`,
      [booking_code, gown_id, customer_name, customer_phone, rental_date, return_date, total_price, dp_amount, payment_status, notes]
    );

    const [created] = await pool.query(
      `SELECT b.*, g.name AS gown_name, g.code AS gown_code, g.image_url AS gown_image
       FROM bookings b JOIN gowns g ON g.id = b.gown_id WHERE b.id = ?`,
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Booking gaun berhasil dibuat',
      data: created[0],
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal membuat booking', error: err.message });
  }
});

app.put('/api/bookings/:id', authenticate, async (req, res) => {
  try {
    const id = req.params.id;
    const [existingRows] = await pool.query('SELECT * FROM bookings WHERE id = ? LIMIT 1', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Data booking tidak ditemukan' });
    }
    const existing = existingRows[0];

    const gown_id = req.body.gown_id ? Number(req.body.gown_id) : existing.gown_id;
    const customer_name = sanitizeString(req.body.customer_name || existing.customer_name);
    const customer_phone = sanitizeString(req.body.customer_phone || existing.customer_phone);
    const rental_date = sanitizeString(req.body.rental_date || existing.rental_date);
    const return_date =
      req.body.return_date !== undefined ? sanitizeString(req.body.return_date) || null : existing.return_date;
    const total_price =
      req.body.total_price !== undefined ? Number(req.body.total_price) : Number(existing.total_price);
    const dp_amount = req.body.dp_amount !== undefined ? Number(req.body.dp_amount) : Number(existing.dp_amount);
    const payment_status = sanitizeString(req.body.payment_status || existing.payment_status);
    const booking_status = sanitizeString(req.body.booking_status || existing.booking_status);
    const notes = req.body.notes !== undefined ? sanitizeString(req.body.notes) : existing.notes;

    if (booking_status !== 'batal') {
      const [conflict] = await pool.query(
        `SELECT id, booking_code, customer_name FROM bookings
         WHERE gown_id = ? AND rental_date = ? AND booking_status != 'batal' AND id != ?
         LIMIT 1`,
        [gown_id, rental_date, id]
      );
      if (conflict.length > 0) {
        return res.status(409).json({
          success: false,
          message: `Konflik jadwal: gaun sudah terbooking pada ${rental_date} (${conflict[0].booking_code})`,
        });
      }
    }

    await pool.query(
      `UPDATE bookings
       SET gown_id = ?, customer_name = ?, customer_phone = ?, rental_date = ?, return_date = ?,
           total_price = ?, dp_amount = ?, payment_status = ?, booking_status = ?, notes = ?
       WHERE id = ?`,
      [
        gown_id,
        customer_name,
        customer_phone,
        rental_date,
        return_date,
        total_price,
        dp_amount,
        payment_status,
        booking_status,
        notes,
        id,
      ]
    );

    const [updated] = await pool.query(
      `SELECT b.*, g.name AS gown_name, g.code AS gown_code, g.image_url AS gown_image
       FROM bookings b JOIN gowns g ON g.id = b.gown_id WHERE b.id = ?`,
      [id]
    );

    res.json({ success: true, message: 'Booking berhasil diperbarui', data: updated[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui booking', error: err.message });
  }
});

app.patch('/api/bookings/:id/status', authenticate, async (req, res) => {
  try {
    const id = req.params.id;
    const { booking_status, payment_status } = req.body;

    const [existingRows] = await pool.query('SELECT * FROM bookings WHERE id = ? LIMIT 1', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Booking tidak ditemukan' });
    }

    const nextBookingStatus = booking_status || existingRows[0].booking_status;
    const nextPaymentStatus = payment_status || existingRows[0].payment_status;

    await pool.query('UPDATE bookings SET booking_status = ?, payment_status = ? WHERE id = ?', [
      nextBookingStatus,
      nextPaymentStatus,
      id,
    ]);

    res.json({ success: true, message: 'Status booking diperbarui' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui status', error: err.message });
  }
});

app.delete('/api/bookings/:id', authenticate, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM bookings WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Booking tidak ditemukan' });
    }
    res.json({ success: true, message: 'Data booking berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus booking', error: err.message });
  }
});

// ==========================================
// USERS MANAGEMENT ROUTES
// ==========================================
app.get('/api/users', authenticate, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = sanitizeString(req.query.search);
    const role = sanitizeString(req.query.role);

    const allowedSort = {
      name: 'name',
      email: 'email',
      role: 'role',
      created_at: 'created_at',
    };
    const sortBy = allowedSort[req.query.sortBy] || 'id';
    const sortOrder = req.query.sortOrder === 'asc' ? 'ASC' : 'DESC';

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(name LIKE ? OR email LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term);
    }

    if (role && role !== 'all') {
      conditions.push('role = ?');
      params.push(role);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM users ${whereClause}`, params);
    const total = Number(countRows[0].total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const [rows] = await pool.query(
      `SELECT id, name, email, role, created_at FROM users ${whereClause} ORDER BY ${sortBy} ${sortOrder} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows,
      pagination: { page, limit, total, totalPages },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat data users', error: err.message });
  }
});

app.post('/api/users', authenticate, async (req, res) => {
  try {
    const name = sanitizeString(req.body.name);
    const email = sanitizeString(req.body.email).toLowerCase();
    const password = req.body.password || '';
    const role = ['admin', 'staff'].includes(req.body.role) ? req.body.role : 'staff';

    if (!name || !email || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Nama, email, dan password minimal 6 karakter wajib diisi',
      });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Email sudah terdaftar' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await pool.query('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [
      name,
      email,
      hashed,
      role,
    ]);

    const [created] = await pool.query('SELECT id, name, email, role, created_at FROM users WHERE id = ?', [
      result.insertId,
    ]);
    res.status(201).json({ success: true, message: 'User berhasil ditambahkan', data: created[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menambahkan user', error: err.message });
  }
});

app.put('/api/users/:id', authenticate, async (req, res) => {
  try {
    const id = req.params.id;
    const [existingRows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
    }
    const existing = existingRows[0];

    const name = sanitizeString(req.body.name || existing.name);
    const email = sanitizeString(req.body.email || existing.email).toLowerCase();
    const role = ['admin', 'staff'].includes(req.body.role) ? req.body.role : existing.role;
    const password = req.body.password || '';

    if (!name || !email) {
      return res.status(400).json({ success: false, message: 'Nama dan email wajib diisi' });
    }

    const [dup] = await pool.query('SELECT id FROM users WHERE email = ? AND id != ? LIMIT 1', [email, id]);
    if (dup.length > 0) {
      return res.status(409).json({ success: false, message: 'Email sudah digunakan user lain' });
    }

    if (password && password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password baru minimal 6 karakter' });
    }

    if (password) {
      const hashed = await bcrypt.hash(password, 10);
      await pool.query('UPDATE users SET name = ?, email = ?, role = ?, password = ? WHERE id = ?', [
        name,
        email,
        role,
        hashed,
        id,
      ]);
    } else {
      await pool.query('UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?', [name, email, role, id]);
    }

    const [updated] = await pool.query('SELECT id, name, email, role, created_at FROM users WHERE id = ?', [id]);
    res.json({ success: true, message: 'Data user berhasil diperbarui', data: updated[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui user', error: err.message });
  }
});

app.delete('/api/users/:id', authenticate, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (req.user.id === id) {
      return res.status(400).json({ success: false, message: 'Tidak dapat menghapus akun yang sedang login' });
    }
    const [result] = await pool.query('DELETE FROM users WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
    }
    res.json({ success: true, message: 'User berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus user', error: err.message });
  }
});

// ==========================================
// REPORTS ROUTES (Date Range Filter)
// ==========================================
app.get('/api/reports/bookings', authenticate, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const startDate = sanitizeString(req.query.startDate);
    const endDate = sanitizeString(req.query.endDate);
    const status = sanitizeString(req.query.status);
    const paymentStatus = sanitizeString(req.query.payment_status);
    const search = sanitizeString(req.query.search);

    const conditions = [];
    const params = [];

    if (startDate && endDate) {
      conditions.push('b.rental_date BETWEEN ? AND ?');
      params.push(startDate, endDate);
    } else if (startDate) {
      conditions.push('b.rental_date >= ?');
      params.push(startDate);
    } else if (endDate) {
      conditions.push('b.rental_date <= ?');
      params.push(endDate);
    }

    if (status && status !== 'all') {
      conditions.push('b.booking_status = ?');
      params.push(status);
    }

    if (paymentStatus && paymentStatus !== 'all') {
      conditions.push('b.payment_status = ?');
      params.push(paymentStatus);
    }

    if (search) {
      conditions.push('(b.booking_code LIKE ? OR b.customer_name LIKE ? OR g.name LIKE ? OR g.code LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [[summaryRow]] = await pool.query(
      `SELECT
        COUNT(*) AS total_transactions,
        COALESCE(SUM(CASE WHEN b.booking_status != 'batal' THEN b.total_price ELSE 0 END), 0) AS total_revenue,
        COALESCE(SUM(CASE WHEN b.booking_status != 'batal' THEN b.dp_amount ELSE 0 END), 0) AS total_paid,
        COALESCE(SUM(CASE WHEN b.booking_status != 'batal' THEN GREATEST(0, b.total_price - b.dp_amount) ELSE 0 END), 0) AS total_remaining,
        SUM(CASE WHEN b.booking_status IN ('booked', 'diambil') THEN 1 ELSE 0 END) AS active_count,
        SUM(CASE WHEN b.booking_status = 'selesai' THEN 1 ELSE 0 END) AS completed_count,
        SUM(CASE WHEN b.booking_status = 'batal' THEN 1 ELSE 0 END) AS cancelled_count
       FROM bookings b
       JOIN gowns g ON g.id = b.gown_id
       ${whereClause}`,
      params
    );

    const total = Number(summaryRow.total_transactions || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const [rows] = await pool.query(
      `SELECT b.*, g.name AS gown_name, g.code AS gown_code, g.category AS gown_category, g.image_url AS gown_image
       FROM bookings b
       JOIN gowns g ON g.id = b.gown_id
       ${whereClause}
       ORDER BY b.rental_date DESC, b.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows.map((r) => ({
        ...r,
        total_price: Number(r.total_price),
        dp_amount: Number(r.dp_amount),
      })),
      summary: {
        total_transactions: Number(summaryRow.total_transactions || 0),
        total_revenue: Number(summaryRow.total_revenue || 0),
        total_paid: Number(summaryRow.total_paid || 0),
        total_remaining: Number(summaryRow.total_remaining || 0),
        active_count: Number(summaryRow.active_count || 0),
        completed_count: Number(summaryRow.completed_count || 0),
        cancelled_count: Number(summaryRow.cancelled_count || 0),
      },
      pagination: { page, limit, total, totalPages },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat laporan booking', error: err.message });
  }
});

// ==========================================
// USERS MANAGEMENT ROUTES
// ==========================================
app.get('/api/users', authenticate, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = sanitizeString(req.query.search);
    const role = sanitizeString(req.query.role);

    const allowedSort = {
      name: 'name',
      email: 'email',
      role: 'role',
      created_at: 'created_at',
    };
    const sortBy = allowedSort[req.query.sortBy] || 'id';
    const sortOrder = req.query.sortOrder === 'asc' ? 'ASC' : 'DESC';

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(name LIKE ? OR email LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term);
    }

    if (role && role !== 'all') {
      conditions.push('role = ?');
      params.push(role);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM users ${whereClause}`, params);
    const total = Number(countRows[0].total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const [rows] = await pool.query(
      `SELECT id, name, email, role, created_at FROM users ${whereClause} ORDER BY ${sortBy} ${sortOrder} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows,
      pagination: { page, limit, total, totalPages },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat data users', error: err.message });
  }
});

app.post('/api/users', authenticate, async (req, res) => {
  try {
    const name = sanitizeString(req.body.name);
    const email = sanitizeString(req.body.email).toLowerCase();
    const password = req.body.password || '';
    const role = ['admin', 'staff'].includes(req.body.role) ? req.body.role : 'staff';

    if (!name || !email || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Nama, email, dan password minimal 6 karakter wajib diisi',
      });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Email sudah terdaftar' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await pool.query('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [
      name,
      email,
      hashed,
      role,
    ]);

    const [created] = await pool.query('SELECT id, name, email, role, created_at FROM users WHERE id = ?', [
      result.insertId,
    ]);
    res.status(201).json({ success: true, message: 'User berhasil ditambahkan', data: created[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menambahkan user', error: err.message });
  }
});

app.put('/api/users/:id', authenticate, async (req, res) => {
  try {
    const id = req.params.id;
    const [existingRows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
    }
    const existing = existingRows[0];

    const name = sanitizeString(req.body.name || existing.name);
    const email = sanitizeString(req.body.email || existing.email).toLowerCase();
    const role = ['admin', 'staff'].includes(req.body.role) ? req.body.role : existing.role;
    const password = req.body.password || '';

    if (!name || !email) {
      return res.status(400).json({ success: false, message: 'Nama dan email wajib diisi' });
    }

    const [dup] = await pool.query('SELECT id FROM users WHERE email = ? AND id != ? LIMIT 1', [email, id]);
    if (dup.length > 0) {
      return res.status(409).json({ success: false, message: 'Email sudah digunakan user lain' });
    }

    if (password && password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password baru minimal 6 karakter' });
    }

    if (password) {
      const hashed = await bcrypt.hash(password, 10);
      await pool.query('UPDATE users SET name = ?, email = ?, role = ?, password = ? WHERE id = ?', [
        name,
        email,
        role,
        hashed,
        id,
      ]);
    } else {
      await pool.query('UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?', [name, email, role, id]);
    }

    const [updated] = await pool.query('SELECT id, name, email, role, created_at FROM users WHERE id = ?', [id]);
    res.json({ success: true, message: 'Data user berhasil diperbarui', data: updated[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui user', error: err.message });
  }
});

app.delete('/api/users/:id', authenticate, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (req.user.id === id) {
      return res.status(400).json({ success: false, message: 'Tidak dapat menghapus akun yang sedang login' });
    }
    const [result] = await pool.query('DELETE FROM users WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
    }
    res.json({ success: true, message: 'User berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus user', error: err.message });
  }
});

// ==========================================
// REPORTS ROUTES (Date Range Filter)
// ==========================================
app.get('/api/reports/bookings', authenticate, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const startDate = sanitizeString(req.query.startDate);
    const endDate = sanitizeString(req.query.endDate);
    const status = sanitizeString(req.query.status);
    const paymentStatus = sanitizeString(req.query.payment_status);
    const search = sanitizeString(req.query.search);

    const conditions = [];
    const params = [];

    if (startDate && endDate) {
      conditions.push('b.rental_date BETWEEN ? AND ?');
      params.push(startDate, endDate);
    } else if (startDate) {
      conditions.push('b.rental_date >= ?');
      params.push(startDate);
    } else if (endDate) {
      conditions.push('b.rental_date <= ?');
      params.push(endDate);
    }

    if (status && status !== 'all') {
      conditions.push('b.booking_status = ?');
      params.push(status);
    }

    if (paymentStatus && paymentStatus !== 'all') {
      conditions.push('b.payment_status = ?');
      params.push(paymentStatus);
    }

    if (search) {
      conditions.push('(b.booking_code LIKE ? OR b.customer_name LIKE ? OR g.name LIKE ? OR g.code LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [[summaryRow]] = await pool.query(
      `SELECT
        COUNT(*) AS total_transactions,
        COALESCE(SUM(CASE WHEN b.booking_status != 'batal' THEN b.total_price ELSE 0 END), 0) AS total_revenue,
        COALESCE(SUM(CASE WHEN b.booking_status != 'batal' THEN b.dp_amount ELSE 0 END), 0) AS total_paid,
        COALESCE(SUM(CASE WHEN b.booking_status != 'batal' THEN GREATEST(0, b.total_price - b.dp_amount) ELSE 0 END), 0) AS total_remaining,
        SUM(CASE WHEN b.booking_status IN ('booked', 'diambil') THEN 1 ELSE 0 END) AS active_count,
        SUM(CASE WHEN b.booking_status = 'selesai' THEN 1 ELSE 0 END) AS completed_count,
        SUM(CASE WHEN b.booking_status = 'batal' THEN 1 ELSE 0 END) AS cancelled_count
       FROM bookings b
       JOIN gowns g ON g.id = b.gown_id
       ${whereClause}`,
      params
    );

    const total = Number(summaryRow.total_transactions || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const [rows] = await pool.query(
      `SELECT b.*, g.name AS gown_name, g.code AS gown_code, g.category AS gown_category, g.image_url AS gown_image
       FROM bookings b
       JOIN gowns g ON g.id = b.gown_id
       ${whereClause}
       ORDER BY b.rental_date DESC, b.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows.map((r) => ({
        ...r,
        total_price: Number(r.total_price),
        dp_amount: Number(r.dp_amount),
      })),
      summary: {
        total_transactions: Number(summaryRow.total_transactions || 0),
        total_revenue: Number(summaryRow.total_revenue || 0),
        total_paid: Number(summaryRow.total_paid || 0),
        total_remaining: Number(summaryRow.total_remaining || 0),
        active_count: Number(summaryRow.active_count || 0),
        completed_count: Number(summaryRow.completed_count || 0),
        cancelled_count: Number(summaryRow.cancelled_count || 0),
      },
      pagination: { page, limit, total, totalPages },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat laporan booking', error: err.message });
  }
});

// ==========================================
// CATEGORIES MANAGEMENT ROUTES
// ==========================================
app.get('/api/categories', authenticate, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = sanitizeString(req.query.search);
    const itemType = sanitizeString(req.query.item_type);

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(c.name LIKE ? OR c.description LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term);
    }

    if (itemType && itemType !== 'all') {
      conditions.push('c.item_type = ?');
      params.push(itemType);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM categories c ${whereClause}`, params);
    const total = Number(countRows[0].total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const [rows] = await pool.query(
      `SELECT c.*, (SELECT COUNT(*) FROM gowns g WHERE g.category = c.name AND g.item_type = c.item_type) AS gown_count
       FROM categories c
       ${whereClause}
       ORDER BY c.name ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows,
      pagination: { page, limit, total, totalPages },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat data kategori', error: err.message });
  }
});

app.post('/api/categories', authenticate, async (req, res) => {
  try {
    const name = sanitizeString(req.body.name);
    const description = sanitizeString(req.body.description);
    const item_type = sanitizeString(req.body.item_type) || 'baju_pengantin';

    if (!name) {
      return res.status(400).json({ success: false, message: 'Nama kategori wajib diisi' });
    }

    const [existing] = await pool.query('SELECT id FROM categories WHERE name = ? AND item_type = ? LIMIT 1', [
      name,
      item_type,
    ]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: `Folder "${name}" sudah ada` });
    }

    const [result] = await pool.query('INSERT INTO categories (item_type, name, description) VALUES (?, ?, ?)', [
      item_type,
      name,
      description,
    ]);
    const [created] = await pool.query('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, message: 'Folder berhasil ditambahkan', data: created[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menambahkan folder', error: err.message });
  }
});

app.put('/api/categories/:id', authenticate, async (req, res) => {
  try {
    const id = req.params.id;
    const [existingRows] = await pool.query('SELECT * FROM categories WHERE id = ? LIMIT 1', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Folder tidak ditemukan' });
    }
    const existing = existingRows[0];

    const name = sanitizeString(req.body.name || existing.name);
    const description = req.body.description !== undefined ? sanitizeString(req.body.description) : existing.description;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Nama folder wajib diisi' });
    }

    const [dup] = await pool.query('SELECT id FROM categories WHERE name = ? AND item_type = ? AND id != ? LIMIT 1', [
      name,
      existing.item_type,
      id,
    ]);
    if (dup.length > 0) {
      return res.status(409).json({ success: false, message: `Folder "${name}" sudah ada` });
    }

    await pool.query('UPDATE categories SET name = ?, description = ? WHERE id = ?', [name, description, id]);
    if (existing.name !== name) {
      await pool.query('UPDATE gowns SET category = ? WHERE category = ? AND item_type = ?', [
        name,
        existing.name,
        existing.item_type,
      ]);
    }

    const [updated] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
    res.json({ success: true, message: 'Folder berhasil diperbarui', data: updated[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui folder', error: err.message });
  }
});

app.delete('/api/categories/:id', authenticate, async (req, res) => {
  try {
    const id = req.params.id;
    const [existingRows] = await pool.query('SELECT * FROM categories WHERE id = ? LIMIT 1', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Folder tidak ditemukan' });
    }

    const [used] = await pool.query('SELECT COUNT(*) AS cnt FROM gowns WHERE category = ? AND item_type = ?', [
      existingRows[0].name,
      existingRows[0].item_type,
    ]);
    if (used[0].cnt > 0) {
      return res.status(400).json({
        success: false,
        message: `Kategori "${existingRows[0].name}" masih digunakan oleh ${used[0].cnt} gaun`,
      });
    }

    await pool.query('DELETE FROM categories WHERE id = ?', [id]);
    res.json({ success: true, message: 'Kategori berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus kategori', error: err.message });
  }
});

// ==========================================
// CATEGORIES MANAGEMENT ROUTES
// ==========================================
app.get('/api/categories', authenticate, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = sanitizeString(req.query.search);
    const itemType = sanitizeString(req.query.item_type);

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(c.name LIKE ? OR c.description LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term);
    }

    if (itemType && itemType !== 'all') {
      conditions.push('c.item_type = ?');
      params.push(itemType);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM categories c ${whereClause}`, params);
    const total = Number(countRows[0].total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const [rows] = await pool.query(
      `SELECT c.*, (SELECT COUNT(*) FROM gowns g WHERE g.category = c.name AND g.item_type = c.item_type) AS gown_count
       FROM categories c
       ${whereClause}
       ORDER BY c.name ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json({
      success: true,
      data: rows,
      pagination: { page, limit, total, totalPages },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat data kategori', error: err.message });
  }
});

app.post('/api/categories', authenticate, async (req, res) => {
  try {
    const name = sanitizeString(req.body.name);
    const description = sanitizeString(req.body.description);
    const item_type = sanitizeString(req.body.item_type) || 'baju_pengantin';

    if (!name) {
      return res.status(400).json({ success: false, message: 'Nama kategori wajib diisi' });
    }

    const [existing] = await pool.query('SELECT id FROM categories WHERE name = ? AND item_type = ? LIMIT 1', [
      name,
      item_type,
    ]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: `Folder "${name}" sudah ada` });
    }

    const [result] = await pool.query('INSERT INTO categories (item_type, name, description) VALUES (?, ?, ?)', [
      item_type,
      name,
      description,
    ]);
    const [created] = await pool.query('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, message: 'Folder berhasil ditambahkan', data: created[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menambahkan folder', error: err.message });
  }
});

app.put('/api/categories/:id', authenticate, async (req, res) => {
  try {
    const id = req.params.id;
    const [existingRows] = await pool.query('SELECT * FROM categories WHERE id = ? LIMIT 1', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Folder tidak ditemukan' });
    }
    const existing = existingRows[0];

    const name = sanitizeString(req.body.name || existing.name);
    const description = req.body.description !== undefined ? sanitizeString(req.body.description) : existing.description;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Nama folder wajib diisi' });
    }

    const [dup] = await pool.query('SELECT id FROM categories WHERE name = ? AND item_type = ? AND id != ? LIMIT 1', [
      name,
      existing.item_type,
      id,
    ]);
    if (dup.length > 0) {
      return res.status(409).json({ success: false, message: `Folder "${name}" sudah ada` });
    }

    await pool.query('UPDATE categories SET name = ?, description = ? WHERE id = ?', [name, description, id]);
    if (existing.name !== name) {
      await pool.query('UPDATE gowns SET category = ? WHERE category = ? AND item_type = ?', [
        name,
        existing.name,
        existing.item_type,
      ]);
    }

    const [updated] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
    res.json({ success: true, message: 'Folder berhasil diperbarui', data: updated[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui folder', error: err.message });
  }
});

app.delete('/api/categories/:id', authenticate, async (req, res) => {
  try {
    const id = req.params.id;
    const [existingRows] = await pool.query('SELECT * FROM categories WHERE id = ? LIMIT 1', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Folder tidak ditemukan' });
    }

    const [used] = await pool.query('SELECT COUNT(*) AS cnt FROM gowns WHERE category = ? AND item_type = ?', [
      existingRows[0].name,
      existingRows[0].item_type,
    ]);
    if (used[0].cnt > 0) {
      return res.status(400).json({
        success: false,
        message: `Kategori "${existingRows[0].name}" masih digunakan oleh ${used[0].cnt} gaun`,
      });
    }

    await pool.query('DELETE FROM categories WHERE id = ?', [id]);
    res.json({ success: true, message: 'Kategori berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus kategori', error: err.message });
  }
});

// ==========================================
// INVOICES ROUTES
// ==========================================
app.get('/api/invoices', authenticate, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = sanitizeString(req.query.search);
    const paymentStatus = sanitizeString(req.query.payment_status);

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(invoice_code LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ? OR package_title LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }

    if (paymentStatus && paymentStatus !== 'all') {
      conditions.push('payment_status = ?');
      params.push(paymentStatus);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM invoices ${whereClause}`, params);
    const total = Number(countRows[0].total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const [rows] = await pool.query(
      `SELECT * FROM invoices ${whereClause} ORDER BY id DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const formatted = rows.map((r) => {
      let parsedItems = {};
      try {
        parsedItems = typeof r.items_json === 'string' ? JSON.parse(r.items_json) : r.items_json || {};
      } catch {
        parsedItems = {};
      }
      return {
        ...r,
        items: parsedItems,
        subtotal: Number(r.subtotal),
        discount: Number(r.discount),
        total_amount: Number(r.total_amount),
        dp_amount: Number(r.dp_amount),
      };
    });

    res.json({
      success: true,
      data: formatted,
      pagination: { page, limit, total, totalPages },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memuat data invoice', error: err.message });
  }
});

app.post('/api/invoices', authenticate, async (req, res) => {
  try {
    const customer_name = sanitizeString(req.body.customer_name);
    const customer_phone = sanitizeString(req.body.customer_phone);
    const event_date = sanitizeString(req.body.event_date) || null;
    const package_title = sanitizeString(req.body.package_title) || 'Paket Wedding & Makeup';
    const items = req.body.items && typeof req.body.items === 'object' ? req.body.items : {};

    const harga = Number(items.harga) || 0;
    const gaun_premium = Number(items.gaun_premium) || 0;
    const makeup_tambahan = Number(items.makeup_tambahan) || 0;
    const henna = Number(items.henna) || 0;
    const transport = Number(items.transport) || 0;
    const lainnya = Number(items.lainnya) || 0;

    const total_amount = harga + gaun_premium + makeup_tambahan + henna + transport + lainnya;
    const dp_amount = Number(req.body.dp_amount) || 0;
    const notes = sanitizeString(req.body.notes);

    if (!customer_name) {
      return res.status(400).json({ success: false, message: 'Nama klien / penyewa wajib diisi' });
    }

    let payment_status = 'belum_lunas';
    if (total_amount > 0 && dp_amount >= total_amount) payment_status = 'lunas';
    else if (dp_amount > 0) payment_status = 'dp';

    const todayCompact = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const invoice_code = `INV-${todayCompact}-${Math.floor(100 + Math.random() * 900)}`;

    const itemsPayload = {
      harga,
      gaun_premium,
      makeup_tambahan,
      henna,
      transport,
      lainnya,
    };

    const [result] = await pool.query(
      `INSERT INTO invoices (invoice_code, customer_name, customer_phone, event_date, package_title, items_json, subtotal, discount, total_amount, dp_amount, payment_status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`,
      [
        invoice_code,
        customer_name,
        customer_phone,
        event_date,
        package_title,
        JSON.stringify(itemsPayload),
        total_amount,
        total_amount,
        dp_amount,
        payment_status,
        notes,
      ]
    );

    const [created] = await pool.query('SELECT * FROM invoices WHERE id = ?', [result.insertId]);
    res.status(201).json({
      success: true,
      message: 'Invoice berhasil dibuat',
      data: {
        ...created[0],
        items: itemsPayload,
        total_amount: Number(created[0].total_amount),
        dp_amount: Number(created[0].dp_amount),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal membuat invoice', error: err.message });
  }
});

app.put('/api/invoices/:id', authenticate, async (req, res) => {
  try {
    const id = req.params.id;
    const [existingRows] = await pool.query('SELECT * FROM invoices WHERE id = ? LIMIT 1', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Invoice tidak ditemukan' });
    }
    const existing = existingRows[0];

    const customer_name = sanitizeString(req.body.customer_name || existing.customer_name);
    const customer_phone =
      req.body.customer_phone !== undefined ? sanitizeString(req.body.customer_phone) : existing.customer_phone;
    const event_date =
      req.body.event_date !== undefined ? sanitizeString(req.body.event_date) || null : existing.event_date;
    const package_title = sanitizeString(req.body.package_title || existing.package_title);
    const items = req.body.items && typeof req.body.items === 'object' ? req.body.items : {};

    const harga = Number(items.harga) || 0;
    const gaun_premium = Number(items.gaun_premium) || 0;
    const makeup_tambahan = Number(items.makeup_tambahan) || 0;
    const henna = Number(items.henna) || 0;
    const transport = Number(items.transport) || 0;
    const lainnya = Number(items.lainnya) || 0;

    const total_amount = harga + gaun_premium + makeup_tambahan + henna + transport + lainnya;
    const dp_amount = req.body.dp_amount !== undefined ? Number(req.body.dp_amount) || 0 : Number(existing.dp_amount);
    const notes = req.body.notes !== undefined ? sanitizeString(req.body.notes) : existing.notes;

    let payment_status = 'belum_lunas';
    if (total_amount > 0 && dp_amount >= total_amount) payment_status = 'lunas';
    else if (dp_amount > 0) payment_status = 'dp';

    const itemsPayload = {
      harga,
      gaun_premium,
      makeup_tambahan,
      henna,
      transport,
      lainnya,
    };

    await pool.query(
      `UPDATE invoices
       SET customer_name = ?, customer_phone = ?, event_date = ?, package_title = ?, items_json = ?,
           subtotal = ?, total_amount = ?, dp_amount = ?, payment_status = ?, notes = ?
       WHERE id = ?`,
      [
        customer_name,
        customer_phone,
        event_date,
        package_title,
        JSON.stringify(itemsPayload),
        total_amount,
        total_amount,
        dp_amount,
        payment_status,
        notes,
        id,
      ]
    );

    const [updated] = await pool.query('SELECT * FROM invoices WHERE id = ?', [id]);
    res.json({
      success: true,
      message: 'Invoice berhasil diperbarui',
      data: {
        ...updated[0],
        items: itemsPayload,
        total_amount: Number(updated[0].total_amount),
        dp_amount: Number(updated[0].dp_amount),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui invoice', error: err.message });
  }
});

app.delete('/api/invoices/:id', authenticate, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM invoices WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Invoice tidak ditemukan' });
    }
    res.json({ success: true, message: 'Invoice berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Gagal menghapus invoice', error: err.message });
  }
});

// Global Error Handler (including Multer errors)
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ success: false, message: `Upload error: ${err.message}` });
  }
  if (err) {
    return res.status(400).json({ success: false, message: err.message || 'Terjadi kesalahan pada server' });
  }
});

app.listen(PORT, () => {
  console.log(`Fuah Makeup Rental API running on http://localhost:${PORT}`);
});
