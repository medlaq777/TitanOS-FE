import type { NextConfig } from "next";

const minioBrowserOrigin =
process.env.MINIO_BROWSER_ORIGIN ||
process.env.NEXT_PUBLIC_MINIO_ORIGIN ||
"http://127.0.0.1:9000";

const nextConfig: NextConfig = {
  output: "standalone",
  reactCompiler: true,
  images: {
    dangerouslyAllowLocalIP: true,
    remotePatterns: [
    {
      protocol: "https",
      hostname: "lh3.googleusercontent.com"
    },
    { protocol: "https", hostname: "loremflickr.com", pathname: "/**" },
    { protocol: "http", hostname: "localhost", port: "3000", pathname: "/api/storage/public/file" },
    { protocol: "http", hostname: "127.0.0.1", port: "3000", pathname: "/api/storage/public/file" },
    { protocol: "http", hostname: "localhost", port: "9000", pathname: "/**" },
    { protocol: "http", hostname: "127.0.0.1", port: "9000", pathname: "/**" }]

  },
  async rewrites() {
    const base = minioBrowserOrigin.replace(/\/$/, "");
    return [
    {
      source: "/_minio/:path*",
      destination: `${base}/:path*`
    }];

  }
};

export default nextConfig;
