import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import * as argon2 from 'argon2';

async function main() {
  const pool = new pg.Pool({ connectionString: process.env['DATABASE_URL'] });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  // Clean existing data
  await prisma.blacklistedToken.deleteMany();
  await prisma.authSession.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.restaurant.deleteMany();
  await prisma.paymentMethod.deleteMany();
  await prisma.user.deleteMany();

  const password = await argon2.hash('password123');

  // ─── Users ──────────────────────────────────────
  const admin = await prisma.user.create({
    data: {
      email: 'nickfury@example.com',
      password,
      name: 'Nick Fury',
      role: 'ADMIN',
      country: null,
    },
  });

  const managerIndia = await prisma.user.create({
    data: {
      email: 'captainmarvel@example.com',
      password,
      name: 'Captain Marvel',
      role: 'MANAGER',
      country: 'INDIA',
    },
  });

  const managerUs = await prisma.user.create({
    data: {
      email: 'captainamerica@example.com',
      password,
      name: 'Captain America',
      role: 'MANAGER',
      country: 'AMERICA',
    },
  });

  const thanos = await prisma.user.create({
    data: {
      email: 'thanos@example.com',
      password,
      name: 'Thanos',
      role: 'MEMBER',
      country: 'INDIA',
    },
  });

  const thor = await prisma.user.create({
    data: {
      email: 'thor@example.com',
      password,
      name: 'Thor',
      role: 'MEMBER',
      country: 'INDIA',
    },
  });

  const travis = await prisma.user.create({
    data: {
      email: 'travis@example.com',
      password,
      name: 'Travis',
      role: 'MEMBER',
      country: 'AMERICA',
    },
  });

  // ─── Restaurants ────────────────────────────────
  const tajMahal = await prisma.restaurant.create({
    data: {
      name: 'Taj Mahal Palace',
      country: 'INDIA',
      menuItems: {
        create: [
          {
            name: 'Butter Chicken',
            description: 'Creamy tomato-based curry with tender chicken',
            price: 350,
          },
          {
            name: 'Biryani',
            description: 'Aromatic basmati rice with spices and meat',
            price: 400,
          },
          { name: 'Paneer Tikka', description: 'Grilled cottage cheese with spices', price: 280 },
          { name: 'Naan', description: 'Traditional Indian flatbread', price: 60 },
          { name: 'Gulab Jamun', description: 'Sweet milk-solid dumplings in syrup', price: 120 },
        ],
      },
    },
  });

  await prisma.restaurant.create({
    data: {
      name: 'Spice Garden',
      country: 'INDIA',
      menuItems: {
        create: [
          { name: 'Masala Dosa', description: 'Crispy rice crepe with potato filling', price: 180 },
          { name: 'Chole Bhature', description: 'Spiced chickpeas with fried bread', price: 200 },
          { name: 'Tandoori Chicken', description: 'Clay-oven roasted chicken', price: 380 },
          { name: 'Mango Lassi', description: 'Sweet mango yogurt drink', price: 100 },
        ],
      },
    },
  });

  const burgerBarn = await prisma.restaurant.create({
    data: {
      name: 'Burger Barn',
      country: 'AMERICA',
      menuItems: {
        create: [
          {
            name: 'Classic Burger',
            description: 'Beef patty with lettuce, tomato, cheese',
            price: 12.99,
          },
          {
            name: 'BBQ Bacon Burger',
            description: 'Smoky BBQ sauce with crispy bacon',
            price: 15.99,
          },
          {
            name: 'Loaded Fries',
            description: 'Fries with cheese, bacon, and jalapeños',
            price: 8.99,
          },
          { name: 'Milkshake', description: 'Classic vanilla milkshake', price: 6.99 },
        ],
      },
    },
  });

  await prisma.restaurant.create({
    data: {
      name: 'Pizza Palace',
      country: 'AMERICA',
      menuItems: {
        create: [
          {
            name: 'Margherita Pizza',
            description: 'Classic tomato, mozzarella, basil',
            price: 14.99,
          },
          {
            name: 'Pepperoni Pizza',
            description: 'Loaded with pepperoni and cheese',
            price: 16.99,
          },
          {
            name: 'Caesar Salad',
            description: 'Romaine, croutons, parmesan, Caesar dressing',
            price: 9.99,
          },
          {
            name: 'Garlic Bread',
            description: 'Toasted with garlic butter and herbs',
            price: 5.99,
          },
          {
            name: 'Tiramisu',
            description: 'Classic Italian coffee-flavoured dessert',
            price: 8.99,
          },
        ],
      },
    },
  });

  // ─── Payment Methods ────────────────────────────
  await prisma.paymentMethod.create({
    data: { userId: admin.id, type: 'CREDIT_CARD', last4: '7777' },
  });

  await prisma.paymentMethod.create({
    data: { userId: thanos.id, type: 'CREDIT_CARD', last4: '4242' },
  });

  await prisma.paymentMethod.create({
    data: { userId: thanos.id, type: 'UPI', last4: '9876' },
  });

  await prisma.paymentMethod.create({
    data: { userId: thor.id, type: 'DEBIT_CARD', last4: '3333' },
  });

  await prisma.paymentMethod.create({
    data: { userId: travis.id, type: 'CREDIT_CARD', last4: '1234' },
  });

  await prisma.paymentMethod.create({
    data: { userId: managerIndia.id, type: 'WALLET', last4: '0000' },
  });

  await prisma.paymentMethod.create({
    data: { userId: managerUs.id, type: 'CREDIT_CARD', last4: '9999' },
  });

  // ─── Carts (pre-populate for demo) ──────────────
  const tajMenuItems = await prisma.menuItem.findMany({
    where: { restaurantId: tajMahal.id },
  });

  const burgerMenuItems = await prisma.menuItem.findMany({
    where: { restaurantId: burgerBarn.id },
  });

  // Thanos cart (Indian food)
  await prisma.cart.create({
    data: {
      userId: thanos.id,
      items: {
        create: [
          { menuItemId: tajMenuItems[0].id, quantity: 2 },
          { menuItemId: tajMenuItems[1].id, quantity: 1 },
        ],
      },
    },
  });

  // Travis cart (American food)
  await prisma.cart.create({
    data: {
      userId: travis.id,
      items: {
        create: [
          { menuItemId: burgerMenuItems[0].id, quantity: 3 },
          { menuItemId: burgerMenuItems[2].id, quantity: 1 },
        ],
      },
    },
  });

  console.log('Seed completed successfully!');
  console.log('Users:', {
    admin: admin.email,
    managerIndia: managerIndia.email,
    managerUs: managerUs.email,
    thanos: thanos.email,
    thor: thor.email,
    travis: travis.email,
  });
  console.log('Password for all users: password123');

  await prisma.$disconnect();
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
