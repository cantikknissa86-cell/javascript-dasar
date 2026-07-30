const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

(async () => {
  try {
    await prisma.$connect();
    const book = await prisma.book.findFirst();
    console.log('book', book);

    const authorRecord = await prisma.author.upsert({
      where: { name: 'Test Author' },
      update: {},
      create: { name: 'Test Author' },
    });
    const categoryRecord = await prisma.category.upsert({
      where: { name: 'Test Category' },
      update: {},
      create: { name: 'Test Category' },
    });

    const updatedBook = await prisma.book.update({
      where: { id: book.id },
      data: {
        title: 'Test Edit',
        author: 'Test Author',
        category: 'Test Category',
        authorId: authorRecord.id,
        categoryId: categoryRecord.id,
      },
    });

    console.log('updated', updatedBook);
  } catch (error) {
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }
})();
