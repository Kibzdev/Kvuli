import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // Case study covers/gallery, service/vertical/category/client
      // icons — every real image the admin uploads goes to ImageKit (see
      // lib/imagekit.ts). Without this, next/image rejects the URL at
      // runtime ("hostname is not configured").
      { protocol: "https", hostname: "ik.imagekit.io" },
    ],
  },
};

export default nextConfig;
