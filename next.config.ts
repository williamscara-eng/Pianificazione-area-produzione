import type { NextConfig } from 'next';

// Configurazione Next.js: l'app è interamente lato client (Konva usa il canvas del browser)
const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
