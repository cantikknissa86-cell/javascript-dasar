const express = require('express');
const path = require('path');
const app = express();
const PORT = 3000;

// Melayani file statis dari folder 'views'
app.use(express.static(path.join(__dirname, 'views')));

// Data Dummy Buku
const booksData = [
  { id: 1, title: 'Laskar Pelangi', author: 'Andrea Hirata', year: 2005 },
  { id: 2, title: 'Bumi Manusia', author: 'Pramoedya Ananta Toer', year: 1980 },
  { id: 3, title: 'Cantik Itu Luka', author: 'Eka Kurniawan', year: 2002 },
  { id: 4, title: 'Filosofi Teras', author: 'Henry Manampiring', year: 2018 }
];

// Data Dummy Penulis
const authorsData = [
  { id: 1, name: 'Andrea Hirata', country: 'Indonesia', totalBooks: 12 },
  { id: 2, name: 'Pramoedya Ananta Toer', country: 'Indonesia', totalBooks: 30 },
  { id: 3, name: 'Eka Kurniawan', country: 'Indonesia', totalBooks: 8 },
  { id: 4, name: 'Henry Manampiring', country: 'Indonesia', totalBooks: 4 }
];

// --- ENDPOINT DATA JSON (API DATA) ---
app.get('/api/data/books', (req, res) => {
  res.json(booksData);
});

app.get('/api/data/authors', (req, res) => {
  res.json(authorsData);
});

// --- ENDPOINT UNTUK MEMBUKA HALAMAN HTML ---
app.get('/api/books', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'books.html'));
});

app.get('/api/authors', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'authors.html'));
});

// Halaman Utama
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});