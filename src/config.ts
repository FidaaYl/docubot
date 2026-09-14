import dotenv from 'dotenv';
import { z } from 'zod';
import path from 'path';

dotenv.config();

const envSchema = z.object({
  DISCORD_TOKEN: z.string().default(''),
  DISCORD_CLIENT_ID: z.string().default(''),
  DISCORD_GUILD_ID: z.string().optional(),
  SUPPORT_ROLE_ID: z.string().optional(),
  SUPPORT_LOG_CHANNEL_ID: z.string().optional(),
  AI_PROVIDER: z.enum(['gemini', 'mock', 'openai']).default('gemini'),
  GEMINI_API_KEY: z.string().default(''),
  GEMINI_EMBEDDING_MODEL: z.string().default('text-embedding-004'),
  GEMINI_CHAT_MODEL: z.string().default('gemini-1.5-flash'),
  DATABASE_PATH: z.string().default(path.join(process.cwd(), 'data', 'docubot.db')),
});

export const config = envSchema.parse(process.env);
