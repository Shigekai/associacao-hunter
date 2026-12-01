import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      bodySizeLimit: '3mb',
    },
  },
  images: {
    qualities: [75, 85],
    imageSizes: [32, 48, 64, 96, 128, 256, 384, 512],
    localPatterns: [
      { pathname: '/characters/**', search: '' },
      { pathname: '/api/hunters/*/portrait', search: '' },
    ],
  },
};

export default nextConfig;
