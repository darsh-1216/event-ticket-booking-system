import 'dotenv/config';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key_for_jest';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
