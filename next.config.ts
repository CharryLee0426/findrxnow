import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // AVIF first for the hero's static tablet frame (the largest image); quality 60 is the landing fallback's setting.
  images: { formats: ["image/avif", "image/webp"], qualities: [60, 75] },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
