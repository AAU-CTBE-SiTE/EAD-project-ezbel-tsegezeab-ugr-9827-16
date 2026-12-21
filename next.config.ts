import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    // External image hosts (e.g., hotel CDN or object storage) can be added here when configured.
    unoptimized: false,
  },
};

export default nextConfig;
