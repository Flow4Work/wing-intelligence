const config = {
  distDir: process.env.INTEL_BUILD_DIR || '.next-wing-6118',
  ...(process.env.INTEL_TSCONFIG ? { typescript: { tsconfigPath: process.env.INTEL_TSCONFIG } } : {}),
  devIndicators: false,
  /* Ship the SQLite snapshot next to the serverless functions so the demo workspace is never empty. */
  outputFileTracingIncludes: { '/api/**': ['./seed/workspace.sqlite'] },
  outputFileTracingExcludes: { '/**': ['.env*', 'data/**', 'scripts/**', '**/*.bak'] },
  productionBrowserSourceMaps: false,
  poweredByHeader: false,
  async redirects() {
    return [{ source: '/campaigns/:path*', destination: '/', permanent: false }];
  },
  async headers() {
    return [
      { source: '/:path*', headers: [
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
      ] },
      { source: '/shared/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      { source: '/join/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ];
  },
};
export default config;