/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@planet-earth/shared", "@planet-earth/ui"],
  images: {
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
