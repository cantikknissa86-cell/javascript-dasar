const express = require('express');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const PORT = 3000;
const JWT_SECRET = 'secret_key_kalkulator_suhu';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- ROUTING HALAMAN ---

// 1. Redirect halaman utama (/) ke /login
app.get('/', (req, res) => {
  res.redirect('/login');
});

// 2. Route /login -> menyajikan public/login.html
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// 3. Route /konversi-suhu -> menyajikan public/konversi.html
app.get('/konversi-suhu', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'konversi.html'));
});

// --- API ENDPOINTS ---

// API Login
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  if (username === 'admin' && password === 'password123') {
    const token = jwt.sign({ username, role: 'admin' }, JWT_SECRET, { expiresIn: '1h' });
    return res.json({ message: 'Login berhasil!', token });
  }

  return res.status(401).json({ message: 'Username atau password salah!' });
});

// Middleware Verifikasi JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Akses ditolak! Token tidak ditemukan.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Token kadaluwarsa atau tidak valid!' });
    }
    req.user = user;
    next();
  });
};

// API Konversi Suhu (Terlindungi JWT)
app.post('/api/konversi', authenticateToken, (req, res) => {
  const { nilai, dari, ke } = req.body;
  let suhuAwal = parseFloat(nilai);

  if (isNaN(suhuAwal)) {
    return res.status(400).json({ message: 'Nilai suhu awal harus berupa angka!' });
  }

  // Konversi dari unit awal ke Celsius
  let celsius;
  switch (dari) {
    case 'C': celsius = suhuAwal; break;
    case 'F': celsius = (suhuAwal - 32) * (5 / 9); break;
    case 'K': celsius = suhuAwal - 273.15; break;
    case 'R': celsius = suhuAwal * (5 / 4); break;
    default: celsius = suhuAwal;
  }

  // Konversi dari Celsius ke unit tujuan
  let hasil;
  switch (ke) {
    case 'C': hasil = celsius; break;
    case 'F': hasil = (celsius * 9 / 5) + 32; break;
    case 'K': hasil = celsius + 273.15; break;
    case 'R': hasil = celsius * (4 / 5); break;
    default: hasil = celsius;
  }

  res.json({
    suhuAwal,
    dari,
    ke,
    hasil: hasil.toFixed(2)
  });
});

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});