const express = require('express');
const Database = require('better-sqlite3');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'store-secret-2025-xK9mP';
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'store.db');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// --- SCHEMA ---
db.exec(`
  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY DEFAULT 1,
    business_name TEXT DEFAULT '',
    business_type TEXT DEFAULT '',
    owner_name TEXT DEFAULT '',
    address TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    email TEXT DEFAULT '',
    tax_id TEXT DEFAULT '',
    currency TEXT DEFAULT 'EUR',
    receipt_footer TEXT DEFAULT 'Faleminderit për blerjen!',
    setup_done INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT DEFAULT 'admin',
    active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    icon TEXT DEFAULT '📦',
    color TEXT DEFAULT '#3B82F6',
    sort_order INTEGER DEFAULT 0,
    active INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER,
    barcode TEXT,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    unit TEXT DEFAULT 'cope',
    buy_price REAL DEFAULT 0,
    sell_price REAL DEFAULT 0,
    stock REAL DEFAULT 0,
    min_stock REAL DEFAULT 0,
    active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id)
  );

  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_number TEXT UNIQUE,
    customer_name TEXT DEFAULT '',
    subtotal REAL DEFAULT 0,
    discount REAL DEFAULT 0,
    tax REAL DEFAULT 0,
    total REAL DEFAULT 0,
    payment_method TEXT DEFAULT 'cash',
    notes TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL,
    product_id INTEGER,
    product_name TEXT NOT NULL,
    product_barcode TEXT DEFAULT '',
    unit TEXT DEFAULT 'cope',
    price REAL NOT NULL,
    quantity REAL NOT NULL,
    subtotal REAL NOT NULL,
    FOREIGN KEY (sale_id) REFERENCES sales(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS stock_movements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    quantity REAL NOT NULL,
    price REAL DEFAULT 0,
    reference TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  INSERT OR IGNORE INTO settings (id) VALUES (1);
`);

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'frontend')));

// --- AUTH MIDDLEWARE ---
function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Pa autorizim' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Token i pavlefshëm' });
  }
}

// --- SETUP ---
app.get('/api/setup/status', (req, res) => {
  const s = db.prepare('SELECT setup_done FROM settings WHERE id=1').get();
  res.json({ done: !!s?.setup_done });
});

app.post('/api/setup', (req, res) => {
  const { business_name, business_type, owner_name, address, phone, email, tax_id, currency, categories, admin_username, admin_password, admin_name } = req.body;
  if (!business_name || !admin_username || !admin_password) return res.status(400).json({ error: 'Fushat e detyrueshme mungojnë' });

  const existing = db.prepare('SELECT id FROM users WHERE username=?').get(admin_username);
  if (existing) return res.status(400).json({ error: 'Ky username ekziston' });

  const hash = bcrypt.hashSync(admin_password, 10);
  db.prepare(`UPDATE settings SET business_name=?,business_type=?,owner_name=?,address=?,phone=?,email=?,tax_id=?,currency=?,setup_done=1 WHERE id=1`)
    .run(business_name, business_type || '', owner_name || '', address || '', phone || '', email || '', tax_id || '', currency || 'EUR');

  db.prepare('INSERT INTO users (username,password_hash,name,role) VALUES (?,?,?,?)')
    .run(admin_username, hash, admin_name || admin_username, 'admin');

  if (categories && Array.isArray(categories)) {
    const ins = db.prepare('INSERT INTO categories (name,icon,color,sort_order) VALUES (?,?,?,?)');
    categories.forEach((c, i) => ins.run(c.name, c.icon || '📦', c.color || '#3B82F6', i));
  }

  const user = db.prepare('SELECT id,username,name,role FROM users WHERE username=?').get(admin_username);
  const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '30d' });
  res.json({ token, user });
});

// --- AUTH ---
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username=? AND active=1').get(username);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) return res.status(401).json({ error: 'Kredencialet e gabuara' });
  const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '30d' });
  res.json({ token, user: { id: user.id, username: user.username, name: user.name, role: user.role } });
});

app.get('/api/auth/me', auth, (req, res) => {
  const user = db.prepare('SELECT id,username,name,role FROM users WHERE id=?').get(req.user.id);
  res.json(user);
});

// --- SETTINGS ---
app.get('/api/settings', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM settings WHERE id=1').get());
});

app.put('/api/settings', auth, (req, res) => {
  const { business_name, owner_name, address, phone, email, tax_id, currency, receipt_footer } = req.body;
  db.prepare(`UPDATE settings SET business_name=?,owner_name=?,address=?,phone=?,email=?,tax_id=?,currency=?,receipt_footer=? WHERE id=1`)
    .run(business_name, owner_name, address, phone, email, tax_id, currency, receipt_footer);
  res.json(db.prepare('SELECT * FROM settings WHERE id=1').get());
});

// --- CATEGORIES ---
app.get('/api/categories', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM categories ORDER BY sort_order,name').all());
});

app.post('/api/categories', auth, (req, res) => {
  const { name, icon, color } = req.body;
  const maxOrder = db.prepare('SELECT MAX(sort_order) as m FROM categories').get().m || 0;
  const r = db.prepare('INSERT INTO categories (name,icon,color,sort_order) VALUES (?,?,?,?)').run(name, icon || '📦', color || '#3B82F6', maxOrder + 1);
  res.json(db.prepare('SELECT * FROM categories WHERE id=?').get(r.lastInsertRowid));
});

app.put('/api/categories/:id', auth, (req, res) => {
  const { name, icon, color, active } = req.body;
  db.prepare('UPDATE categories SET name=?,icon=?,color=?,active=? WHERE id=?').run(name, icon, color, active !== undefined ? active : 1, req.params.id);
  res.json(db.prepare('SELECT * FROM categories WHERE id=?').get(req.params.id));
});

app.delete('/api/categories/:id', auth, (req, res) => {
  db.prepare('DELETE FROM categories WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// --- PRODUCTS ---
app.get('/api/products', auth, (req, res) => {
  const { q, category_id, low_stock, active } = req.query;
  let sql = `SELECT p.*, c.name as category_name, c.icon as category_icon FROM products p LEFT JOIN categories c ON p.category_id=c.id WHERE 1=1`;
  const params = [];
  if (active !== 'all') { sql += ' AND p.active=1'; }
  if (q) { sql += ' AND (p.name LIKE ? OR p.barcode LIKE ?)'; params.push(`%${q}%`, `%${q}%`); }
  if (category_id) { sql += ' AND p.category_id=?'; params.push(category_id); }
  if (low_stock === '1') { sql += ' AND p.stock <= p.min_stock AND p.min_stock > 0'; }
  sql += ' ORDER BY p.name';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/products/barcode/:code', auth, (req, res) => {
  const p = db.prepare('SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id=c.id WHERE p.barcode=? AND p.active=1').get(req.params.code);
  if (!p) return res.status(404).json({ error: 'Produkti nuk u gjet' });
  res.json(p);
});

app.get('/api/products/:id', auth, (req, res) => {
  const p = db.prepare('SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id=c.id WHERE p.id=?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Produkti nuk u gjet' });
  res.json(p);
});

app.post('/api/products', auth, (req, res) => {
  const { category_id, barcode, name, description, unit, buy_price, sell_price, stock, min_stock } = req.body;
  if (!name) return res.status(400).json({ error: 'Emri i produktit nevojitet' });
  const r = db.prepare('INSERT INTO products (category_id,barcode,name,description,unit,buy_price,sell_price,stock,min_stock) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(category_id || null, barcode || '', name, description || '', unit || 'cope', buy_price || 0, sell_price || 0, stock || 0, min_stock || 0);
  if (stock > 0) {
    db.prepare('INSERT INTO stock_movements (product_id,type,quantity,price,notes) VALUES (?,?,?,?,?)').run(r.lastInsertRowid, 'hyrje', stock, buy_price || 0, 'Stoku fillestar');
  }
  res.json(db.prepare('SELECT * FROM products WHERE id=?').get(r.lastInsertRowid));
});

app.put('/api/products/:id', auth, (req, res) => {
  const { category_id, barcode, name, description, unit, buy_price, sell_price, min_stock, active } = req.body;
  const old = db.prepare('SELECT * FROM products WHERE id=?').get(req.params.id);
  if (!old) return res.status(404).json({ error: 'Produkti nuk u gjet' });
  db.prepare('UPDATE products SET category_id=?,barcode=?,name=?,description=?,unit=?,buy_price=?,sell_price=?,min_stock=?,active=? WHERE id=?')
    .run(category_id || null, barcode || '', name, description || '', unit || 'cope', buy_price || 0, sell_price || 0, min_stock || 0, active !== undefined ? active : 1, req.params.id);
  res.json(db.prepare('SELECT * FROM products WHERE id=?').get(req.params.id));
});

app.delete('/api/products/:id', auth, (req, res) => {
  db.prepare('UPDATE products SET active=0 WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

// --- STOCK ADJUSTMENT ---
app.post('/api/stock/adjustment', auth, (req, res) => {
  const { product_id, type, quantity, price, notes } = req.body;
  const product = db.prepare('SELECT * FROM products WHERE id=?').get(product_id);
  if (!product) return res.status(404).json({ error: 'Produkti nuk u gjet' });

  let newStock = product.stock;
  if (type === 'hyrje') newStock += quantity;
  else if (type === 'dalje') {
    if (product.stock < quantity) return res.status(400).json({ error: 'Stoku i pamjaftueshëm' });
    newStock -= quantity;
  } else if (type === 'korrigjim') newStock = quantity;

  db.prepare('UPDATE products SET stock=? WHERE id=?').run(newStock, product_id);
  db.prepare('INSERT INTO stock_movements (product_id,type,quantity,price,notes) VALUES (?,?,?,?,?)').run(product_id, type, quantity, price || 0, notes || '');
  res.json({ ok: true, new_stock: newStock });
});

app.get('/api/stock/movements', auth, (req, res) => {
  const { product_id, type, date_from, date_to, limit = 100 } = req.query;
  let sql = `SELECT sm.*, p.name as product_name, p.barcode FROM stock_movements sm JOIN products p ON sm.product_id=p.id WHERE 1=1`;
  const params = [];
  if (product_id) { sql += ' AND sm.product_id=?'; params.push(product_id); }
  if (type) { sql += ' AND sm.type=?'; params.push(type); }
  if (date_from) { sql += ' AND DATE(sm.created_at)>=?'; params.push(date_from); }
  if (date_to) { sql += ' AND DATE(sm.created_at)<=?'; params.push(date_to); }
  sql += ' ORDER BY sm.created_at DESC LIMIT ?';
  params.push(parseInt(limit));
  res.json(db.prepare(sql).all(...params));
});

// --- SALES ---
function generateSaleNumber() {
  const date = new Date();
  const prefix = `${date.getFullYear()}${String(date.getMonth()+1).padStart(2,'0')}${String(date.getDate()).padStart(2,'0')}`;
  const last = db.prepare("SELECT sale_number FROM sales WHERE sale_number LIKE ? ORDER BY id DESC LIMIT 1").get(prefix+'%');
  if (!last) return prefix + '001';
  const num = parseInt(last.sale_number.slice(-3)) + 1;
  return prefix + String(num).padStart(3, '0');
}

app.get('/api/sales', auth, (req, res) => {
  const { date_from, date_to, payment_method, limit = 50, offset = 0 } = req.query;
  let sql = 'SELECT * FROM sales WHERE 1=1';
  const params = [];
  if (date_from) { sql += ' AND DATE(created_at)>=?'; params.push(date_from); }
  if (date_to) { sql += ' AND DATE(created_at)<=?'; params.push(date_to); }
  if (payment_method) { sql += ' AND payment_method=?'; params.push(payment_method); }
  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));
  const sales = db.prepare(sql).all(...params);
  const total = db.prepare(sql.replace('SELECT *', 'SELECT COUNT(*) as cnt').replace('ORDER BY created_at DESC LIMIT ? OFFSET ?', '')).get(...params.slice(0, -2));
  res.json({ sales, total: total?.cnt || 0 });
});

app.get('/api/sales/:id', auth, (req, res) => {
  const sale = db.prepare('SELECT * FROM sales WHERE id=?').get(req.params.id);
  if (!sale) return res.status(404).json({ error: 'Shitja nuk u gjet' });
  const items = db.prepare('SELECT * FROM sale_items WHERE sale_id=?').all(req.params.id);
  const settings = db.prepare('SELECT * FROM settings WHERE id=1').get();
  res.json({ ...sale, items, settings });
});

app.post('/api/sales', auth, (req, res) => {
  const { customer_name, items, discount, tax, payment_method, notes } = req.body;
  if (!items || !items.length) return res.status(400).json({ error: 'Nuk ka produkte' });

  const sale_number = generateSaleNumber();
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const disc = discount || 0;
  const taxAmt = tax || 0;
  const total = subtotal - disc + taxAmt;

  const r = db.prepare('INSERT INTO sales (sale_number,customer_name,subtotal,discount,tax,total,payment_method,notes) VALUES (?,?,?,?,?,?,?,?)')
    .run(sale_number, customer_name || '', subtotal, disc, taxAmt, total, payment_method || 'cash', notes || '');

  const insItem = db.prepare('INSERT INTO sale_items (sale_id,product_id,product_name,product_barcode,unit,price,quantity,subtotal) VALUES (?,?,?,?,?,?,?,?)');

  for (const item of items) {
    insItem.run(r.lastInsertRowid, item.product_id || null, item.product_name, item.product_barcode || '', item.unit || 'cope', item.price, item.quantity, item.price * item.quantity);
    if (item.product_id) {
      db.prepare('UPDATE products SET stock=stock-? WHERE id=?').run(item.quantity, item.product_id);
      db.prepare('INSERT INTO stock_movements (product_id,type,quantity,price,reference,notes) VALUES (?,?,?,?,?,?)').run(item.product_id, 'shitje', item.quantity, item.price, sale_number, '');
    }
  }

  const sale = db.prepare('SELECT * FROM sales WHERE id=?').get(r.lastInsertRowid);
  const saleItems = db.prepare('SELECT * FROM sale_items WHERE sale_id=?').all(r.lastInsertRowid);
  const settings = db.prepare('SELECT * FROM settings WHERE id=1').get();
  res.json({ ...sale, items: saleItems, settings });
});

// --- REPORTS ---
app.get('/api/reports/dashboard', auth, (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const month_start = today.slice(0, 7) + '-01';

  const todaySales = db.prepare("SELECT COUNT(*) as cnt, COALESCE(SUM(total),0) as revenue FROM sales WHERE DATE(created_at)=?").get(today);
  const monthSales = db.prepare("SELECT COUNT(*) as cnt, COALESCE(SUM(total),0) as revenue FROM sales WHERE DATE(created_at)>=?").get(month_start);
  const totalProducts = db.prepare("SELECT COUNT(*) as cnt FROM products WHERE active=1").get();
  const lowStock = db.prepare("SELECT COUNT(*) as cnt FROM products WHERE active=1 AND stock<=min_stock AND min_stock>0").get();
  const topProducts = db.prepare(`SELECT p.name, SUM(si.quantity) as qty, SUM(si.subtotal) as revenue FROM sale_items si JOIN products p ON si.product_id=p.id JOIN sales s ON si.sale_id=s.id WHERE DATE(s.created_at)>=? GROUP BY p.id ORDER BY revenue DESC LIMIT 5`).all(month_start);
  const recentSales = db.prepare("SELECT * FROM sales ORDER BY created_at DESC LIMIT 5").all();
  const salesChart = db.prepare(`SELECT DATE(created_at) as date, COALESCE(SUM(total),0) as revenue, COUNT(*) as cnt FROM sales WHERE DATE(created_at)>=date('now','-7 days') GROUP BY DATE(created_at) ORDER BY date`).all();

  res.json({ todaySales, monthSales, totalProducts: totalProducts.cnt, lowStock: lowStock.cnt, topProducts, recentSales, salesChart });
});

app.get('/api/reports/sales', auth, (req, res) => {
  const { date_from, date_to } = req.query;
  const from = date_from || new Date().toISOString().split('T')[0].slice(0, 7) + '-01';
  const to = date_to || new Date().toISOString().split('T')[0];

  const summary = db.prepare(`SELECT COUNT(*) as total_sales, COALESCE(SUM(total),0) as revenue, COALESCE(SUM(discount),0) as total_discount, COALESCE(AVG(total),0) as avg_sale FROM sales WHERE DATE(created_at)>=? AND DATE(created_at)<=?`).get(from, to);
  const byPayment = db.prepare(`SELECT payment_method, COUNT(*) as cnt, COALESCE(SUM(total),0) as revenue FROM sales WHERE DATE(created_at)>=? AND DATE(created_at)<=? GROUP BY payment_method`).all(from, to);
  const daily = db.prepare(`SELECT DATE(created_at) as date, COUNT(*) as cnt, COALESCE(SUM(total),0) as revenue FROM sales WHERE DATE(created_at)>=? AND DATE(created_at)<=? GROUP BY DATE(created_at) ORDER BY date`).all(from, to);
  const topProducts = db.prepare(`SELECT p.name, p.barcode, SUM(si.quantity) as qty, SUM(si.subtotal) as revenue FROM sale_items si LEFT JOIN products p ON si.product_id=p.id JOIN sales s ON si.sale_id=s.id WHERE DATE(s.created_at)>=? AND DATE(s.created_at)<=? GROUP BY si.product_id ORDER BY revenue DESC LIMIT 10`).all(from, to);

  res.json({ summary, byPayment, daily, topProducts, period: { from, to } });
});

app.get('/api/reports/stock', auth, (req, res) => {
  const products = db.prepare(`SELECT p.*, c.name as category_name, c.icon as category_icon, (p.stock * p.sell_price) as stock_value FROM products p LEFT JOIN categories c ON p.category_id=c.id WHERE p.active=1 ORDER BY c.name, p.name`).all();
  const summary = db.prepare(`SELECT COUNT(*) as total, SUM(stock*sell_price) as total_value, SUM(CASE WHEN stock<=0 THEN 1 ELSE 0 END) as out_of_stock, SUM(CASE WHEN stock<=min_stock AND min_stock>0 THEN 1 ELSE 0 END) as low_stock FROM products WHERE active=1`).get();
  const byCategory = db.prepare(`SELECT c.name, c.icon, COUNT(p.id) as products, SUM(p.stock) as total_qty, SUM(p.stock*p.sell_price) as value FROM products p LEFT JOIN categories c ON p.category_id=c.id WHERE p.active=1 GROUP BY p.category_id ORDER BY c.name`).all();
  res.json({ products, summary, byCategory });
});

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

app.listen(PORT, () => console.log(`Store server running on port ${PORT}`));
