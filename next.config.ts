import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  serverExternalPackages: ["@react-pdf/renderer", "@libsql/client", "sharp", "nodemailer"],
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [480, 768, 1080, 1440, 1920],
  },
  async rewrites() {
    return [{ source: "/brochure.pdf", destination: "/api/brochure" }];
  },
};

export default nextConfig;
