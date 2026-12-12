import fs from 'node:fs';
import path from 'node:path';
import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

export default function createNextConfig(phase: string): NextConfig {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;
  const monorepoRoot = path.resolve(process.cwd(), '../..');
  const isMonorepo = fs.existsSync(path.join(monorepoRoot, 'pnpm-workspace.yaml'));

  return {
    poweredByHeader: false,
    output: isDev ? undefined : 'export',
    pageExtensions: isDev
      ? ['tsx', 'ts', 'jsx', 'js', 'dev.ts']
      : ['tsx', 'ts', 'jsx', 'js'],
    turbopack: {
      root: isMonorepo ? monorepoRoot : process.cwd(),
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
    ...(isDev
      ? {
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
        }
      : {}),
  };
}
