import type { NextConfig } from 'next';

// Configurazione Next.js: l'app è interamente lato client (Konva usa il canvas del browser)
const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Konva prova a importare il pacchetto "canvas" (serve solo in Node): lo escludiamo dal bundle
  webpack: (config) => {
    config.externals = [...(config.externals ?? []), { canvas: 'canvas' }];
    return config;
  },
};

export default nextConfig;
