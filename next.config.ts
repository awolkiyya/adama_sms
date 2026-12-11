
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const apiUrl = process.env.NEXT_PUBLIC_API_URL;

if (!apiUrl) {
  throw new Error("NEXT_PUBLIC_API_URL is not configured.");
}

const normalizedApiUrl = apiUrl
  .replace(/\/+$/, "")
  .replace(/\/api\/v1$/, "");

const nextConfig: NextConfig = {
  output: "standalone",

  reactStrictMode: true,

  poweredByHeader: false,

  allowedDevOrigins: [
    "192.168.3.1",
    "172.25.10.74",
    "192.168.1.208",
    "192.168.8.121",
  ],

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
