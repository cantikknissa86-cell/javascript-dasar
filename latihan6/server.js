const express = require('express');
const app = express();
const port = 3000;

app.use(express.json());

app.get('/', (req, res) => {
  res.json({ message: "Hello World!" });
});

// Ubah bagian ini menggunakan res.json({})
app.post('/', (req, res) => {
  res.json({
    message: "Ini adalah respon dari request POST!"
  });
});

app.listen(port, () => {
  console.log(`Server berjalan di http://localhost:${port}`);
});