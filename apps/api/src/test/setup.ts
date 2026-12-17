/**
 * Vitest setup — load env for tests
 */
import dotenv from 'dotenv';
dotenv.config();

process.env.NODE_ENV = process.env.NODE_ENV || 'test';
process.env.JWT_ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET || 'test_access_secret_min_32_chars_long!!';
process.env.JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || 'test_refresh_secret_min_32_chars_long!';
process.env.FLAG_SECRET = process.env.FLAG_SECRET || 'test_flag_secret_min_32_chars_long_ok!';
process.env.DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgresql://cq365:cq365_secret@localhost:5432/cyberquest365?schema=public';
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';
process.env.COOKIE_SECURE = 'false';
