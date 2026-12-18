import withPWAInit from "next-pwa";

const DAY = 24 * 60 * 60;

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  skipWaiting: true,
  // Offline fallback for document navigation when the network is unavailable.
  fallbacks: {
    document: "/offline.html",
  },
  runtimeCaching: [
    {
      // Next.js build assets are content-hashed: safe to serve from cache first.
      urlPattern: ({ url }) => url.pathname.startsWith("/_next/static/"),
      handler: "CacheFirst",
      options: {
        cacheName: "bas-lms-next-static",
        expiration: { maxEntries: 128, maxAgeSeconds: 365 * DAY },
        cacheableResponse: { statuses: [0, 200] },
      },
    },
    {
      // App Router RSC payloads for client-side navigation.
      urlPattern: ({ url }) => url.pathname.includes("/_next/data/"),
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "bas-lms-page-data",
        expiration: { maxEntries: 48, maxAgeSeconds: DAY },
        cacheableResponse: { statuses: [0, 200] },
      },
    },
    {
      // sql.js WASM is large but immutable — keep it in its own long-lived cache.
      urlPattern: ({ url }) => url.pathname === "/sql-wasm.wasm",
      handler: "CacheFirst",
      options: {
        cacheName: "bas-lms-sql-wasm",
        expiration: { maxEntries: 2, maxAgeSeconds: 365 * DAY },
        cacheableResponse: { statuses: [0, 200] },
      },
    },
    {
      // Icons, manifest, fonts and images (WASM handled above).
      urlPattern: ({ url }) =>
        /\.(?:js|mjs|css|woff2?|png|jpg|jpeg|gif|svg|webp|ico|json)$/i.test(url.pathname) &&
        !url.pathname.startsWith("/api/"),
      handler: "CacheFirst",
      options: {
        cacheName: "bas-lms-assets",
        expiration: { maxEntries: 128, maxAgeSeconds: 30 * DAY },
        cacheableResponse: { statuses: [0, 200] },
      },
    },
    {
      // Read-only API data (progress dashboards). Never cache mutations.
      urlPattern: ({ url, request }) =>
        url.pathname.startsWith("/api/") && request.method === "GET",
      handler: "NetworkFirst",
      options: {
        cacheName: "bas-lms-api-get",
        networkTimeoutSeconds: 5,
        expiration: { maxEntries: 32, maxAgeSeconds: 5 * 60 },
        cacheableResponse: { statuses: [0, 200] },
      },
    },
    {
      // Progress and dashboard must always reflect the latest SQLite state.
      // Never fall back to a cached copy: stale progress is worse than offline.
      urlPattern: ({ url, request }) =>
        request.method === "GET" &&
        (url.pathname === "/dashboard" || url.pathname === "/progress"),
      handler: "NetworkOnly",
      options: {},
    },
    {
      // Lessons: online first, cached copy when offline.
      urlPattern: ({ url, request }) =>
        request.method === "GET" &&
        (url.pathname.startsWith("/lessons/") ||
          url.pathname.startsWith("/login") ||
          url.pathname.startsWith("/register")),
      handler: "NetworkFirst",
      options: {
        cacheName: "bas-lms-pages-v2",
        networkTimeoutSeconds: 5,
        expiration: { maxEntries: 48, maxAgeSeconds: DAY },
        cacheableResponse: { statuses: [0, 200] },
      },
    },
  ],
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // sql.js needs to be served as a static asset; we also keep it out of server bundling issues.
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
      };
    }
    return config;
  },
};

export default withPWA(nextConfig);
