import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    domains: ["storage.googleapis.com"],
  },
  trailingSlash: true,
  allowedDevOrigins: ['*'],
};

export default nextConfig;
