import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@duozelo/shared'],
  poweredByHeader: false,
};

export default nextConfig;
