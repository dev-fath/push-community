import type { NextConfig } from 'next';
import path from 'node:path';

const nextConfig: NextConfig = {
  transpilePackages: ['@push-community/shared'],
  outputFileTracingRoot: path.join(__dirname, '..'),
  serverExternalPackages: ['firebase-admin', 'bcryptjs'],
};

export default nextConfig;
