import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/familienkalender",
  assetPrefix: "/familienkalender",
  images: { unoptimized: true },
};

export default nextConfig;
