/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  allowedDevOrigins: ['172.25.28.246', '172.25.28.26', '172.25.2.153', '192.168.22.25', '192.168.0.123', '192.168.1.100'],
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
