import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle for the Docker image (deployed with Coolify).
  output: "standalone",
  images: {
    remotePatterns: [
      // YouTube thumbnails (stable URLs).
      { protocol: "https", hostname: "i.ytimg.com" },
    ],
    // TikTok thumbnails are downloaded into /public/thumbnails by `npm run add-video`
    // because TikTok's own thumbnail URLs are signed and expire.
  },
};

export default nextConfig;
