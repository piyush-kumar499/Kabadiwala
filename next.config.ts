import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@libsql/client"],
  experimental: {
    serverActions: {
      // Listing photos are sent as compressed data URLs through a server action.
      bodySizeLimit: "4mb",
    },
  },
};

export default nextConfig;
