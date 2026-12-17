import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The fonts never change under the same name (scripts/check-fonts.mjs
  // enforces it), so a browser keeps them a year and never asks again. With
  // Vercel's default (max-age=0, must-revalidate) every page change waited on
  // the network for them and painted the fallback meanwhile (lib/fonts.ts).
  async headers() {
    return [
      {
        source: "/fonts/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // Only a picture asked for with its content hash (lib/content.ts);
        // the bare path can change under Keystatic and keeps the default.
        source: "/content/:path*",
        has: [{ type: "query", key: "v" }],
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
