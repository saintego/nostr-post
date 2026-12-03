/**
 * What the browser says about the site's storage: used, available, and whether it's kept
 * (`navigator.storage`); unknown where the browser doesn't tell
 */

export interface StorageEstimate {
  /** Bytes used by the site, if known */
  usage?: number;
  /** Bytes the site may use, if known */
  quota?: number;
  /** The browser keeps the data (not cleared under storage pressure) */
  persisted: boolean;
}

export async function storageEstimate(): Promise<StorageEstimate> {
  try {
    const storage = navigator.storage;
    const [estimate, persisted] = await Promise.all([
      storage?.estimate?.() ?? Promise.resolve(undefined),
      storage?.persisted?.() ?? Promise.resolve(false),
    ]);
    return { usage: estimate?.usage, quota: estimate?.quota, persisted };
  } catch {
    return { persisted: false };
  }
}
