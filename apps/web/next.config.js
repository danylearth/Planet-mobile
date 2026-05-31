/** @type {import('next').NextConfig} */
const nextConfig = {
  // output: "export" requires generateStaticParams on all dynamic routes — deferred
  // output: process.env.TAURI_BUILD ? "export" : undefined,
  transpilePackages: ["@planet-earth/shared", "@planet-earth/ui"],
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
};

module.exports = nextConfig;
