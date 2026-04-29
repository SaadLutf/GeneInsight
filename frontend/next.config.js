/** @type {import('next').NextConfig} */
const nextConfig = {
  // Expose the API base URL to the browser at runtime
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000",
  },
};

module.exports = nextConfig;
