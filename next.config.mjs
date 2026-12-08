import { createMDX } from "fumadocs-mdx/next";

const withMDX = createMDX();

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const ogFonts = [
  "./node_modules/geist/dist/fonts/geist-pixel/GeistPixel-Line.woff2",
  "./node_modules/geist/dist/fonts/geist-sans/Geist-Regular.woff2",
  "./node_modules/geist/dist/fonts/geist-sans/Geist-Medium.woff2",
  "./node_modules/geist/dist/fonts/geist-sans/Geist-SemiBold.woff2",
  "./node_modules/geist/dist/fonts/geist-mono/GeistMono-Regular.woff2",
  "./node_modules/geist/dist/fonts/geist-mono/GeistMono-Medium.woff2",
];

/** @type {import('next').NextConfig} */
const config = {
  serverExternalPackages: ["@takumi-rs/core", "takumi-js"],
  outputFileTracingIncludes: {
    "/og/**": ogFonts,
    "/opengraph-image*": ogFonts,
    "/download/opengraph-image*": ogFonts,
  },
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 90],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "Content-Security-Policy", value: contentSecurityPolicy }]
            : []),
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value:
              "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
        ],
      },
    ];
  },
};

export default withMDX(config);
