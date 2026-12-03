/**
 * @nostr-post/nsite - Static sites on Nostr (NIP-5A): the site events, deploying files from the
 * browser and reusing a deployment that's already there. Knows nothing of what the files are.
 */

export {
  DEFAULT_SITE_RELAYS,
  DEFAULT_SITE_SERVERS,
  type DeployOptions,
  type Deployment,
  type DeployStep,
  deploySite,
  findDeployment,
  SITE_EXISTS,
  type SiteFile,
} from './deploy';
export {
  aggregateHash,
  DEFAULT_GATEWAY,
  isSiteName,
  NAMED_SITE_KIND,
  SITE_SNAPSHOT_KIND,
  type SiteInfo,
  type SitePath,
  type SiteTemplate,
  sitePaths,
  siteTemplate,
  siteUrl,
  snapshotTemplate,
  snapshotUrl,
} from './site';
