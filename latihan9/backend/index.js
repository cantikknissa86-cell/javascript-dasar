const express = require('express');
const { PrismaClient } = require('@prisma/client');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cors = require('cors');

const app = express();
const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key_123';

async function ensureAuthorRecord(name) {
  const normalizedName = name.trim();
  const existing = await prisma.author.findUnique({ where: { name: normalizedName } });
  if (existing) return existing;
  return prisma.author.create({ data: { name: normalizedName } });
}

async function ensureCategoryRecord(name) {
  const normalizedName = name.trim();
  const existing = await prisma.category.findUnique({ where: { name: normalizedName } });
  if (existing) return existing;
  return prisma.category.create({ data: { name: normalizedName } });
}

app.use(express.json());
app.use(cors());

// ==========================================
// MIDDLEWARE AUTHENTICATION (Verifikasi JWT)
// ==========================================
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer <token>"

  if (!token) {
    return res.status(401).json({ message: 'Token tidak ditemukan' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ message: 'Token tidak valid atau expired' });
    }
    req.user = decoded; // Menyimpan data payload user dari token
    next();
  });
};

// ==========================================
// API ENDPOINTS
// ==========================================

// 1. LOGIN API (Validasi Email & Password Min 8 Karakter)
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;

  // Validasi Backend: Format Email & Password 8 Karakter
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) {
    return res.status(400).json({ message: 'Format email tidak valid!' });
  }
  if (!password || password.length < 8) {
    return res.status(400).json({ message: 'Password minimal harus 8 karakter!' });
  }

  try {
    // Cari user di database via Prisma
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ message: 'Email atau password salah' });
    }

    // Cek Password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Email atau password salah' });
    }

    // JWT Identitas unik per-user
    const tokenPayload = {
      id: user.id,
      email: user.email,
      name: user.name || 'User'
    };

    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '1h' });

    return res.json({
      message: 'Login berhasil',
      token: token
    });
  } catch (error) {
    return res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
});

// 2. GET /api/me (Validasi Identitas User via Backend)
app.get('/api/me', authenticateToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, email: true, name: true }
    });

    if (!user) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// 3. GET /api/books (Data Buku & Author)
app.get('/api/books', authenticateToken, async (req, res) => {
  const { category } = req.query;
  try {
    const where = {};
    if (category && category !== 'All') {
      where.category = category;
    }

    const books = await prisma.book.findMany({ where, orderBy: { id: 'asc' } });
    res.json({ data: books });
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil data buku' });
  }
});

// 4. GET /api/authors (Daftar Penulis unik)
app.get('/api/authors', authenticateToken, async (req, res) => {
  try {
    const authors = await prisma.author.findMany({ select: { name: true }, orderBy: { name: 'asc' } });
    const data = authors.map((item) => item.name);
    res.json({ data });
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil daftar penulis' });
  }
});

// 5. GET /api/categories (Daftar Kategori unik)
app.get('/api/categories', authenticateToken, async (req, res) => {
  try {
    const categories = await prisma.category.findMany({ select: { name: true }, orderBy: { name: 'asc' } });
    const data = categories.map((item) => item.name);
    res.json({ data });
  } catch (error) {
    res.status(500).json({ message: 'Gagal mengambil daftar kategori' });
  }
});

// 5. POST /api/books (Tambah Buku)
app.post('/api/books', authenticateToken, async (req, res) => {
  const { title, author, category } = req.body;
  if (!title || !author || !category) {
    return res.status(400).json({ message: 'Judul, penulis, dan kategori wajib diisi.' });
  }

  try {
    const authorRecord = await ensureAuthorRecord(author);
    const categoryRecord = await ensureCategoryRecord(category);

    const book = await prisma.book.create({
      data: {
        title,
        author,
        category,
        authorId: authorRecord.id,
        categoryId: categoryRecord.id,
      },
    });
    res.status(201).json({ message: 'Buku berhasil ditambahkan', book });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menambahkan buku' });
  }
});

// 6. PUT /api/books/:id (Edit Buku)
app.put('/api/books/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { title, author, category } = req.body;
  const bookId = Number(id);

  if (!title || !author || !category) {
    return res.status(400).json({ message: 'Judul, penulis, dan kategori wajib diisi.' });
  }

  if (Number.isNaN(bookId)) {
    return res.status(400).json({ message: 'ID buku tidak valid.' });
  }

  try {
    const existingBook = await prisma.book.findUnique({ where: { id: bookId } });
    if (!existingBook) {
      return res.status(404).json({ message: 'Buku tidak ditemukan.' });
    }

    const authorRecord = await ensureAuthorRecord(author);
    const categoryRecord = await ensureCategoryRecord(category);

    const updatedBook = await prisma.book.update({
      where: { id: bookId },
      data: {
        title,
        author,
        category,
        authorId: authorRecord.id,
        categoryId: categoryRecord.id,
      },
    });

    res.json({ message: 'Buku berhasil diperbarui', book: updatedBook });
  } catch (error) {
    console.error('Update book failed:', error);
    res.status(500).json({ message: 'Gagal memperbarui buku', error: error.message });
  }
});

// 7. DELETE /api/books/:id (Hapus Buku)
app.delete('/api/books/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    await prisma.book.delete({ where: { id: Number(id) } });
    res.json({ message: 'Buku berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ message: 'Gagal menghapus buku' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Backend berjalan di http://localhost:${PORT}`);
});