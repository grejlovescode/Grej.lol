import { z } from 'zod';

/** Same rule as the username_format constraint in the database. */
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9](?:[a-z0-9_-]{1,28}[a-z0-9])$/, 'Use 3 to 30 letters, numbers, hyphens or underscores. Start and end with a letter or number.');

/** Drops characters that can never be part of a username while someone types. */
export const cleanUsername = (v: string) => v.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30);
