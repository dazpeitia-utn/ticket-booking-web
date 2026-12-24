import { z } from 'zod';

const envSchema = z.object({
  VITE_API_URL: z.url().default('http://localhost:8000'),
  // The backend has no currency, only cents.
  VITE_CURRENCY: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .default('ARS'),
  VITE_ENABLE_LAB: z.stringbool().default(false),
});

const parsed = envSchema.parse(import.meta.env);

export const env = {
  apiUrl: parsed.VITE_API_URL.replace(/\/+$/, ''),
  currency: parsed.VITE_CURRENCY,
  isLabEnabled: parsed.VITE_ENABLE_LAB,
};
