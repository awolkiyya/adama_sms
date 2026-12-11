
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const apiUrl = process.env.NEXT_PUBLIC_API_URL;

if (!apiUrl) {
  throw new Error("NEXT_PUBLIC_API_URL is not configured.");
}

// Remove trailing slashes and an optional /api/v1 suffix.
// Example:
// http://196.190.216.28:8000/api/v1
// becomes:
// http://196.190.216.28:8000
const normalizedApiUrl = apiUrl
  .replace(/\/+$/, "")
  .replace(/\/api\/v1$/, "");

const nextConfig: NextConfig = {
  // Production Docker deployment
  output: "standalone",

  // React
  reactStrictMode: true,

  // Security
  poweredByHeader: false,


  // Development only
  allowedDevOrigins: ["192.168.3.1", "172.25.10.74","192.168.1.208","192.168.8.121"],

  // Laravel API and Sanctum proxy
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${normalizedApiUrl}/api/v1/:path*`,
      },
      {
        source: "/sanctum/:path*",
        destination: `${normalizedApiUrl}/sanctum/:path*`,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
