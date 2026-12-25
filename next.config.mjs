const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // A self-contained copy that runs on cPanel's Node.js hosting. See the README.
  output: 'standalone',
  devIndicators: false,
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  allowedDevOrigins: ['*.trycloudflare.com'],
  headers: async () => [{ source: '/:path*', headers: securityHeaders }],
};

export default nextConfig;
