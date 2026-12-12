import 'dotenv/config';
import connectDatabase, { disconnectDatabase } from '../config/database.js';
import User from '../models/User.js';

const seedAdmin = async () => {
  const name = process.env.ADMIN_NAME || 'System Admin';
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required.');
  }

  await connectDatabase();

  const normalizedEmail = email.trim().toLowerCase();
  const existingAdmin = await User.findOne({ email: normalizedEmail });

  if (existingAdmin) {
    if (existingAdmin.role !== 'admin') {
      existingAdmin.role = 'admin';
      await existingAdmin.save();
      console.log(`Updated existing user (${normalizedEmail}) to admin role.`);
    } else {
      console.log(`Admin account (${normalizedEmail}) already exists.`);
    }
    return;
  }

  await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: 'admin',
  });

  console.log(`Seeded admin account: ${normalizedEmail}`);
};

seedAdmin()
  .catch((error) => {
    console.error(`Admin seed failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });

