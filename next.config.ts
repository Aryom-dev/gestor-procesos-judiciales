import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@prisma/client"],
  experimental: {
    optimizePackageImports: ["@prisma/client"],
  },
};

export default nextConfig;