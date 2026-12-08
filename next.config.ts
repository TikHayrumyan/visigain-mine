import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  devIndicators: false,
  images: {
    remotePatterns: [
      new URL("https://visigain.com/api/v1/media/**"),
      new URL("https://origin.visigain.com/api/v1/media/**"),
    ],
  },
};

export default nextConfig;
