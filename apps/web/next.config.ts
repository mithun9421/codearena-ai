import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  transpilePackages: ['@codearena/shared-types'],
};

export default nextConfig;
