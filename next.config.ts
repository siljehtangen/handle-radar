import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    // Store prices change at most a few times a day. Caching keeps the app fast
    // and well below Kassalapp's limit of 60 requests per minute.
    prices: {
      stale: 60 * 5,
      revalidate: 60 * 15,
      expire: 60 * 60 * 24,
    },
  },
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
