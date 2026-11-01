import type { NextConfig } from "next";
import { site } from "./src/lib/site";

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  serverExternalPackages: ["@react-pdf/renderer", "@libsql/client", "sharp", "nodemailer"],
  // pdfkit loads its built-in fonts (Helvetica…) dynamically, so the file tracer misses them
  outputFileTracingIncludes: { "/**": ["./node_modules/pdfkit/js/standard-fonts/**/*"] },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [480, 768, 1080, 1440, 1920],
  },
  async rewrites() {
    return [{ source: "/brochure.pdf", destination: "/api/brochure" }];
  },
  // pages removed in David's review, in case anyone has the old links
  async redirects() {
    return [
      { source: "/book", destination: site.honeybook, permanent: false },
      { source: "/estimate", destination: site.honeybook, permanent: false },
      { source: "/explore", destination: "/work", permanent: true },
      { source: "/work/projects", destination: "/work", permanent: true },
    ];
  },
};

export default nextConfig;
