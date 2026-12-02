/** The main CDN's copy of SQLite's wasm */
export declare const DEFAULT_SQLITE_WASM_FALLBACK: string;
/** Rewrites Evolu's wasm load in `code` (module `id`); undefined for other modules */
export declare function withSqliteWasmFallback(
  code: string,
  id: string,
  fallback?: string
): string | undefined;
/** The Vite (Rollup) plugin: put it in `worker.plugins` */
export declare function sqliteWasmFallback(options?: { fallback?: string }): {
  name: string;
  transform(code: string, id: string): { code: string; map: null } | null;
};
