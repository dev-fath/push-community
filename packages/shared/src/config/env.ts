// Design Ref: §7 — validated server environment
import { z } from 'zod';

const supabaseEnvSchema = z.object({
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
});

const firebaseEnvSchema = z.object({
  FIREBASE_PROJECT_ID: z.string().min(1),
  FIREBASE_CLIENT_EMAIL: z.string().email(),
  FIREBASE_PRIVATE_KEY: z.string().min(1),
});

export type SupabaseEnv = z.infer<typeof supabaseEnvSchema>;
export type FirebaseEnv = z.infer<typeof firebaseEnvSchema>;

export function loadSupabaseEnv(
  env: NodeJS.ProcessEnv = process.env,
): SupabaseEnv {
  return supabaseEnvSchema.parse({
    SUPABASE_URL: env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: env.SUPABASE_SERVICE_ROLE_KEY,
  });
}

export function loadFirebaseEnv(
  env: NodeJS.ProcessEnv = process.env,
): FirebaseEnv {
  const privateKey = env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  return firebaseEnvSchema.parse({
    FIREBASE_PROJECT_ID: env.FIREBASE_PROJECT_ID,
    FIREBASE_CLIENT_EMAIL: env.FIREBASE_CLIENT_EMAIL,
    FIREBASE_PRIVATE_KEY: privateKey,
  });
}
