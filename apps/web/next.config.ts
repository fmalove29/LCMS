import type { NextConfig } from 'next';
const config: NextConfig = {
  output: 'export',
  transpilePackages: ['@lendflow/react-ui', '@lendflow/demo-data'],
  images: { unoptimized: true },
};
export default config;
