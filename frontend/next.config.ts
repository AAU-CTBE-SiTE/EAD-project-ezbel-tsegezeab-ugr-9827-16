import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    // Allow external hotel/room image URLs without crashing Next.js Image optimization.
    unoptimized: true,
  },
};

export default nextConfig;
