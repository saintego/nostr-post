// The SQLite wasm fallback (sqliteWasmFallback.mjs) as a loader, for Next (Turbopack or webpack):
//
//   turbopack: { rules: { 'Sqlite.js': { loaders: [require.resolve('@nostr-post/local/build/loader')] } } }

module.exports = function sqliteWasmLoader(source) {
  const done = this.async();
  import('./sqliteWasmFallback.mjs').then(
    ({ withSqliteWasmFallback }) =>
      done(null, withSqliteWasmFallback(source, this.resourcePath) ?? source),
    done
  );
};
