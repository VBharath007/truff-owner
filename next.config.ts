import type { NextConfig } from 'next';

const isStaticExport = process.env.NEXT_OUTPUT_EXPORT === '1';

const config: NextConfig = {
  poweredByHeader: false,
  output: isStaticExport ? 'export' : undefined,
  turbopack: {
    root: process.cwd(),
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  ...(isStaticExport
    ? {}
    : {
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
      }),
};

export default config;
