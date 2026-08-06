import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Next.js defaults Server Action request bodies to 1MB, which a real
      // phone photo blows past instantly. Raised to comfortably cover
      // photos and photobooth videos uploaded through the admin panel.
      bodySizeLimit: "50mb",
    },
  },
};

export default nextConfig;
