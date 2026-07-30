const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  // Password di-hash
  const hashedPassword = await bcrypt.hash('password123', 10);

  // 1. Buat Dummy User
  const user = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: { name: null },
    create: {
      email: 'user@example.com',
      password: hashedPassword,
      // name intentionally omitted to avoid showing a real name
    },
  });

  console.log('User created:', user);

  // 2. Buat data Author dan Category
  const authorNames = ['Andrea Hirata', 'Pramoedya Ananta Toer', 'Henry Manampiring'];
  const categoryNames = ['Fiksi', 'Sejarah', 'Pengembangan Diri'];

  const authors = {};
  for (const name of authorNames) {
    authors[name] = await prisma.author.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  const categories = {};
  for (const name of categoryNames) {
    categories[name] = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  // 3. Reset dan Buat Dummy Data Buku
  await prisma.book.deleteMany();

  const books = [
    { title: 'Laskar Pelangi', author: 'Andrea Hirata', category: 'Fiksi' },
    { title: 'Bumi Manusia', author: 'Pramoedya Ananta Toer', category: 'Sejarah' },
    { title: 'Filosofi Teras', author: 'Henry Manampiring', category: 'Pengembangan Diri' },
  ];

  for (const book of books) {
    await prisma.book.create({
      data: {
        title: book.title,
        author: book.author,
        category: book.category,
        authorId: authors[book.author].id,
        categoryId: categories[book.category].id,
      },
    });
  }

  console.log('Dummy books created!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });