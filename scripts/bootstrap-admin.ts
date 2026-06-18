#!/usr/bin/env tsx
/**
 * Design Ref: §11.4 — Admin bootstrap (manual, one-time)
 * Usage: pnpm bootstrap:admin -- --email admin@example.com --password 'secret'
 */
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';

function parseArgs(argv: string[]) {
  const emailIdx = argv.indexOf('--email');
  const passwordIdx = argv.indexOf('--password');
  const email = emailIdx >= 0 ? argv[emailIdx + 1] : undefined;
  const password = passwordIdx >= 0 ? argv[passwordIdx + 1] : undefined;
  if (!email || !password) {
    console.error(
      'Usage: pnpm bootstrap:admin -- --email admin@example.com --password <password>',
    );
    process.exit(1);
  }
  return { email, password };
}

async function main() {
  const { email, password } = parseArgs(process.argv.slice(2));
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }

  const supabase = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const passwordHash = await bcrypt.hash(password, 12);
  const { data, error } = await supabase
    .from('admins')
    .insert({ email, password_hash: passwordHash, role: 'admin' })
    .select('id, email')
    .single();

  if (error) {
    console.error('Bootstrap failed:', error.message);
    process.exit(1);
  }

  console.log('Admin created:', data);
  console.log('Next: login at /login then enroll MFA at /mfa/enroll');
}

main();
