import type { NextConfig } from 'next';

const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_NATIVE_APP: 'true', NEXT_PUBLIC_MOBILE_APP: 'false' },
  experimental: { externalDir: true },
};

export default config;
