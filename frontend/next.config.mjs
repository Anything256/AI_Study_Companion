/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  experimental: { serverActions: { allowedOrigins: ['localhost:3000'] } },
};

export default nextConfig;
