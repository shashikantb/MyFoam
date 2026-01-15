import "dotenv/config";
import prisma from "./lib/prisma";
import { hashPassword } from "./modules/auth/auth.service";

async function ensureUser(
  name: string,
  email: string,
  password: string,
  role: "ADMIN" | "SALESMAN" | "MARKETING" | "CUSTOMER"
) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return existing;
  }

  const passwordHash = await hashPassword(password);
  return prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
    },
  });
}

async function main() {
  const admin = await ensureUser(
    "Super Admin",
    "admin@example.com",
    "Admin123!",
    "ADMIN"
  );

  await ensureUser(
    "Salesman One",
    "sales1@example.com",
    "Sales123!",
    "SALESMAN"
  );

  await ensureUser(
    "Marketing One",
    "marketing1@example.com",
    "Marketing123!",
    "MARKETING"
  );

  await ensureUser(
    "Demo Customer",
    "customer1@example.com",
    "Customer123!",
    "CUSTOMER"
  );

  const categories = await Promise.all([
    prisma.category.upsert({
      where: { slug: "memory-foam-mattresses" },
      update: {},
      create: {
        name: "Memory Foam Mattresses",
        slug: "memory-foam-mattresses",
        description: "Premium memory foam mattresses",
        status: "ACTIVE",
      },
    }),
    prisma.category.upsert({
      where: { slug: "pu-foam-mattresses" },
      update: {},
      create: {
        name: "PU Foam Mattresses",
        slug: "pu-foam-mattresses",
        description: "Durable PU foam mattresses",
        status: "ACTIVE",
      },
    }),
    prisma.category.upsert({
      where: { slug: "pillows-and-cushions" },
      update: {},
      create: {
        name: "Pillows and Cushions",
        slug: "pillows-and-cushions",
        description: "Foam pillows and cushions",
        status: "ACTIVE",
      },
    }),
  ]);

  const memoryCat = categories[0];
  const puCat = categories[1];
  const pillowCat = categories[2];

  await prisma.product.upsert({
    where: { sku: "MF-Q-6-001" },
    update: {},
    create: {
      name: "Queen Memory Foam Mattress 6 inch",
      description: "High-density memory foam mattress for queen size beds.",
      price: 15000,
      discountPercent: 10,
      sku: "MF-Q-6-001",
      stockQuantity: 20,
      length: 78,
      width: 60,
      thickness: 6,
      foamType: "MEMORY",
      density: 70,
      categoryId: memoryCat.id,
      status: "ACTIVE",
      images: {
        create: [
          {
            url: "https://example.com/images/memory-queen-6-1.jpg",
            sortOrder: 0,
          },
        ],
      },
    },
  });

  await prisma.product.upsert({
    where: { sku: "MF-S-5-001" },
    update: {},
    create: {
      name: "Single Memory Foam Mattress 5 inch",
      description: "Comfortable single bed memory foam mattress.",
      price: 9000,
      discountPercent: 5,
      sku: "MF-S-5-001",
      stockQuantity: 15,
      length: 72,
      width: 36,
      thickness: 5,
      foamType: "MEMORY",
      density: 65,
      categoryId: memoryCat.id,
      status: "ACTIVE",
      images: {
        create: [
          {
            url: "https://example.com/images/memory-single-5-1.jpg",
            sortOrder: 0,
          },
        ],
      },
    },
  });

  await prisma.product.upsert({
    where: { sku: "PU-Q-4-001" },
    update: {},
    create: {
      name: "Queen PU Foam Mattress 4 inch",
      description: "Budget-friendly PU foam mattress.",
      price: 8000,
      discountPercent: 0,
      sku: "PU-Q-4-001",
      stockQuantity: 30,
      length: 78,
      width: 60,
      thickness: 4,
      foamType: "PU",
      density: 50,
      categoryId: puCat.id,
      status: "ACTIVE",
      images: {
        create: [
          {
            url: "https://example.com/images/pu-queen-4-1.jpg",
            sortOrder: 0,
          },
        ],
      },
    },
  });

  await prisma.product.upsert({
    where: { sku: "PILLOW-MEM-001" },
    update: {},
    create: {
      name: "Memory Foam Pillow",
      description: "Neck-supporting memory foam pillow.",
      price: 1500,
      discountPercent: 0,
      sku: "PILLOW-MEM-001",
      stockQuantity: 100,
      foamType: "MEMORY",
      density: 55,
      categoryId: pillowCat.id,
      status: "ACTIVE",
      images: {
        create: [
          {
            url: "https://example.com/images/memory-pillow-1.jpg",
            sortOrder: 0,
          },
        ],
      },
    },
  });

  await prisma.product.upsert({
    where: { sku: "CUSHION-PU-001" },
    update: {},
    create: {
      name: "PU Foam Cushion",
      description: "Soft PU foam cushion for sofas.",
      price: 800,
      discountPercent: 0,
      sku: "CUSHION-PU-001",
      stockQuantity: 120,
      foamType: "PU",
      density: 45,
      categoryId: pillowCat.id,
      status: "ACTIVE",
      images: {
        create: [
          {
            url: "https://example.com/images/pu-cushion-1.jpg",
            sortOrder: 0,
          },
        ],
      },
    },
  });

  process.stdout.write(
    `Seed completed. Admin login: admin@example.com / Admin123!\n`
  );

  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
