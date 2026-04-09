// Seed script — Populate the database with initial data
// Usage: npm run db:seed  (or:  npx tsx prisma/seed.ts)
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...\n");

  // --- Create Admin, Librarian, Provider Users ---
  const defaultPassword = await bcrypt.hash("Admin@123", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@library.com" },
    update: {},
    create: {
      email: "admin@library.com",
      name: "System Admin",
      passwordHash: defaultPassword,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });
  console.log(`✅ Admin created: ${admin.email}`);

  const librarian = await prisma.user.upsert({
    where: { email: "librarian@library.com" },
    update: {},
    create: {
      email: "librarian@library.com",
      name: "Main Librarian",
      passwordHash: defaultPassword,
      role: "LIBRARIAN",
      status: "ACTIVE",
    },
  });
  console.log(`✅ Librarian created: ${librarian.email}`);

  const provider = await prisma.user.upsert({
    where: { email: "provider@library.com" },
    update: {},
    create: {
      email: "provider@library.com",
      name: "Book Provider Alpha",
      passwordHash: defaultPassword,
      role: "PROVIDER",
      status: "ACTIVE",
    },
  });
  console.log(`✅ Provider created: ${provider.email}`);

  // --- Create Student Users ---
  const studentPassword = await bcrypt.hash("Student@123", 12);
  const students = [];

  const studentData = [
    { name: "Aarav Sharma", email: "aarav@student.com", membershipId: "LIB-26-STU001" },
    { name: "Priya Patel", email: "priya@student.com", membershipId: "LIB-26-STU002" },
    { name: "Rahul Kumar", email: "rahul@student.com", membershipId: "LIB-26-STU003" },
    { name: "Sneha Gupta", email: "sneha@student.com", membershipId: "LIB-26-STU004" },
    { name: "Vikram Singh", email: "vikram@student.com", membershipId: "LIB-26-STU005" },
  ];

  for (const data of studentData) {
    const student = await prisma.user.upsert({
      where: { email: data.email },
      update: {},
      create: {
        ...data,
        passwordHash: studentPassword,
        role: "STUDENT",
        status: "ACTIVE",
        borrowingLimit: 5,
      },
    });
    students.push(student);
  }
  console.log(`✅ ${students.length} students created`);

  // --- Create Categories ---
  const categoriesData = [
    { name: "Computer Science", slug: "computer-science", description: "Programming, algorithms, and software engineering" },
    { name: "Mathematics", slug: "mathematics", description: "Pure and applied mathematics" },
    { name: "Physics", slug: "physics", description: "Classical and modern physics" },
    { name: "Literature", slug: "literature", description: "Fiction, poetry, and literary criticism" },
    { name: "History", slug: "history", description: "World history and civilizations" },
    { name: "Engineering", slug: "engineering", description: "Mechanical, electrical, and civil engineering" },
    { name: "Business", slug: "business", description: "Management, marketing, and economics" },
    { name: "Biology", slug: "biology", description: "Life sciences and biotechnology" },
  ];

  const categories = [];
  for (const data of categoriesData) {
    const category = await prisma.category.upsert({
      where: { slug: data.slug },
      update: {},
      create: data,
    });
    categories.push(category);
  }
  console.log(`✅ ${categories.length} categories created`);

  // --- Create Books ---
  const booksData = [
    {
      title: "Introduction to Algorithms",
      author: "Thomas H. Cormen",
      isbn: "978-0262033848",
      categoryId: categories[0].id,
      publisher: "MIT Press",
      publicationYear: 2009,
      totalStock: 10,
      availableStock: 8,
      description: "The leading textbook on algorithms, comprehensive and accessible.",
      location: "Shelf A-1",
    },
    {
      title: "Clean Code",
      author: "Robert C. Martin",
      isbn: "978-0132350884",
      categoryId: categories[0].id,
      publisher: "Prentice Hall",
      publicationYear: 2008,
      totalStock: 7,
      availableStock: 5,
      description: "A handbook of agile software craftsmanship.",
      location: "Shelf A-2",
    },
    {
      title: "Design Patterns",
      author: "Erich Gamma",
      isbn: "978-0201633610",
      categoryId: categories[0].id,
      publisher: "Addison-Wesley",
      publicationYear: 1994,
      totalStock: 5,
      availableStock: 3,
      description: "Elements of reusable object-oriented software.",
      location: "Shelf A-3",
    },
    {
      title: "Calculus: Early Transcendentals",
      author: "James Stewart",
      isbn: "978-1285741550",
      categoryId: categories[1].id,
      publisher: "Cengage Learning",
      publicationYear: 2015,
      totalStock: 12,
      availableStock: 10,
      description: "The most widely used calculus textbook worldwide.",
      location: "Shelf B-1",
    },
    {
      title: "Linear Algebra and Its Applications",
      author: "David C. Lay",
      isbn: "978-0321982384",
      categoryId: categories[1].id,
      publisher: "Pearson",
      publicationYear: 2015,
      totalStock: 8,
      availableStock: 6,
      description: "A modern introduction to linear algebra.",
      location: "Shelf B-2",
    },
    {
      title: "University Physics",
      author: "Hugh D. Young",
      isbn: "978-0321973610",
      categoryId: categories[2].id,
      publisher: "Pearson",
      publicationYear: 2015,
      totalStock: 15,
      availableStock: 12,
      description: "The benchmark for clarity and rigor in physics textbooks.",
      location: "Shelf C-1",
    },
    {
      title: "To Kill a Mockingbird",
      author: "Harper Lee",
      isbn: "978-0061120084",
      categoryId: categories[3].id,
      publisher: "Harper Perennial",
      publicationYear: 2006,
      totalStock: 6,
      availableStock: 4,
      description: "A classic novel of modern American literature.",
      location: "Shelf D-1",
    },
    {
      title: "Pride and Prejudice",
      author: "Jane Austen",
      isbn: "978-0141439518",
      categoryId: categories[3].id,
      publisher: "Penguin Classics",
      publicationYear: 2002,
      totalStock: 4,
      availableStock: 2,
      description: "One of the most popular novels in the English language.",
      location: "Shelf D-2",
    },
    {
      title: "Sapiens: A Brief History of Humankind",
      author: "Yuval Noah Harari",
      isbn: "978-0062316097",
      categoryId: categories[4].id,
      publisher: "Harper",
      publicationYear: 2015,
      totalStock: 9,
      availableStock: 7,
      description: "An exploration of human history from the Stone Age to the Silicon Age.",
      location: "Shelf E-1",
    },
    {
      title: "The Lean Startup",
      author: "Eric Ries",
      isbn: "978-0307887894",
      categoryId: categories[6].id,
      publisher: "Currency",
      publicationYear: 2011,
      totalStock: 5,
      availableStock: 3,
      description: "How today's entrepreneurs use continuous innovation.",
      location: "Shelf G-1",
    },
    {
      title: "Fundamentals of Electric Circuits",
      author: "Charles K. Alexander",
      isbn: "978-0078028229",
      categoryId: categories[5].id,
      publisher: "McGraw-Hill",
      publicationYear: 2012,
      totalStock: 6,
      availableStock: 4,
      description: "A widely used textbook for electric circuits courses.",
      location: "Shelf F-1",
    },
    {
      title: "Molecular Biology of the Cell",
      author: "Bruce Alberts",
      isbn: "978-0815344322",
      categoryId: categories[7].id,
      publisher: "Garland Science",
      publicationYear: 2014,
      totalStock: 3,
      availableStock: 1,
      description: "The classic model for cell biology.",
      location: "Shelf H-1",
      status: "LOW_STOCK" as const,
    },
  ];

  for (const data of booksData) {
    const status = data.status ?? (
      data.availableStock === 0
        ? "OUT_OF_STOCK" as const
        : data.availableStock <= 3
        ? "LOW_STOCK" as const
        : "AVAILABLE" as const
    );

    await prisma.book.upsert({
      where: { isbn: data.isbn },
      update: {},
      create: { ...data, status },
    });
  }
  console.log(`✅ ${booksData.length} books created`);

  // --- Create Suppliers ---
  const suppliersData = [
    {
      name: "BookWorld Distributors",
      email: "orders@bookworld.com",
      phone: "+91-9876543210",
      address: "42 Publisher Lane, Delhi, India",
      contactPerson: "Rajesh Mehta",
    },
    {
      name: "Academic Press India",
      email: "supply@academicpress.in",
      phone: "+91-9876543211",
      address: "18 Knowledge Park, Mumbai, India",
      contactPerson: "Anita Desai",
    },
  ];

  for (const data of suppliersData) {
    await prisma.supplier.upsert({
      where: { id: data.name }, // will fail, creating fresh
      update: {},
      create: data,
    });
  }
  console.log(`✅ ${suppliersData.length} suppliers created`);

  // --- Create sample transactions ---
  const books = await prisma.book.findMany({ take: 3 });

  if (books.length >= 2 && students.length >= 2) {
    const now = new Date();
    const twoWeeksFromNow = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

    await prisma.transaction.create({
      data: {
        userId: students[0].id,
        bookId: books[0].id,
        type: "ISSUE",
        issueDate: oneWeekAgo,
        dueDate: twoWeeksFromNow,
        status: "ACTIVE",
        issuedById: admin.id,
      },
    });

    await prisma.transaction.create({
      data: {
        userId: students[1].id,
        bookId: books[1].id,
        type: "ISSUE",
        issueDate: new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000),
        dueDate: new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000),
        status: "OVERDUE",
        issuedById: admin.id,
      },
    });

    console.log("✅ 2 sample transactions created");
  }

  console.log("\n🎉 Seeding completed successfully!");
  console.log("\n📋 Login credentials:");
  console.log("   Admin: admin@library.com / Admin@123");
  console.log("   Librarian: librarian@library.com / Admin@123");
  console.log("   Provider: provider@library.com / Admin@123");
  console.log("   Student: aarav@student.com / Student@123");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
