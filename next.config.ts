import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // A project's address follows its name: links to the names corrected on
  // 2026-12-26 still open them.
  async redirects() {
    return [
      { source: "/works/mooni-website-promotional", destination: "/works/mooni-promotional-website", permanent: true },
      { source: "/works/haanhuy-birthday-landing-page", destination: "/works/ha-an-huys-birthday-landing-page", permanent: true },
      { source: "/works/haanhuys-birthday-landing-page", destination: "/works/ha-an-huys-birthday-landing-page", permanent: true },
    ];
  },
  // The fonts never change under the same name (scripts/check-fonts.mjs
  // enforces it), so a browser keeps them a year and never asks again. With
  // Vercel's default (max-age=0, must-revalidate) every page change waited on
  // the network for them and painted the fallback meanwhile (lib/fonts.ts).
  async headers() {
    return [
      {
        // Files are only what they say they are, other sites get no more than
        // our address, and nobody else may show the site (or the CMS) in a
        // frame; the CMS preview frames it from the same address.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      {
        source: "/fonts/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // Named by their content (scripts/content-versions.mjs).
        source: "/sized/:file*",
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
