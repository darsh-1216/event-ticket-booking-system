import mongoose from 'mongoose';
import connectDatabase, { disconnectDatabase } from '../../src/config/database.js';

export const connectTestDB = async () => {
  await connectDatabase();
};

export const clearDatabase = async () => {
  const { collections } = mongoose.connection;
  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({}))
  );
};

export const disconnectTestDB = async () => {
  await disconnectDatabase();
};

