/** @type {import('next').NextConfig} */
const basePath = process.env.NOSTR_POST_BASE_PATH ?? '';

const nextConfig = {
  reactStrictMode: true,
  output: 'export',
  basePath,
  assetPrefix: basePath || undefined,
  // Sync's database loads SQLite's wasm from the main CDN where this site's copy doesn't load
  // (an nsite whose servers refuse .wasm files, #504)
  turbopack: {
    rules: { 'Sqlite.js': { loaders: [require.resolve('@nostr-post/local/build/loader')] } },
  },
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;