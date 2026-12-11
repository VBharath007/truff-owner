import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: '/owner',
        destination: '/',
      },
      {
        source: '/owner/:path*',
        destination: '/:path*',
      },
    ];
  },
};

export default config;
