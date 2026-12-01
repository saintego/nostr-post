// Release snapshots of the stylesheets (#470): `releases/<version>/` holds `ui.css` and
// `tokens.css` as they were at that version, with `SHA256SUMS` (for `sha256sum -c`) and
// `integrity.json` (SRI hashes for `<link integrity>`). The Pages site serves each at
// `/ui/<version>/`, so a page or another repo can pin one. Snapshots never change once made.
//
//   node scripts/releases.mjs          snapshot dist/ at package.json's version (pnpm ui:release)
//   node scripts/releases.mjs --check  check every snapshot against its sums
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pkg = fileURLToPath(new URL('..', import.meta.url));
export const RELEASES_DIR = join(pkg, 'releases');
export const RELEASED_FILES = ['ui.css', 'tokens.css'];

const hash = (algorithm, data, encoding) => createHash(algorithm).update(data).digest(encoding);

/** `SHA256SUMS` lines and SRI hashes of a folder's released files */
function sums(dir) {
  const files = RELEASED_FILES.map((name) => [name, readFileSync(join(dir, name))]);
  return {
    sha256sums: files.map(([name, data]) => `${hash('sha256', data, 'hex')}  ${name}\n`).join(''),
    integrity: Object.fromEntries(
      files.map(([name, data]) => [name, `sha384-${hash('sha384', data, 'base64')}`])
    ),
  };
}

const integrityJson = (integrity) => `${JSON.stringify(integrity, null, 2)}\n`;

/** The released versions, oldest first */
export const releasedVersions = () =>
  existsSync(RELEASES_DIR)
    ? readdirSync(RELEASES_DIR, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    : [];

/** Problems with the snapshots: a file changed since its sums were written, or one missing */
export function checkReleases() {
  const problems = [];
  for (const version of releasedVersions()) {
    const dir = join(RELEASES_DIR, version);
    const missing = [...RELEASED_FILES, 'SHA256SUMS', 'integrity.json'].filter(
      (name) => !existsSync(join(dir, name))
    );
    if (missing.length > 0) {
      problems.push(`${version}: missing ${missing.join(', ')}`);
      continue;
    }
    const now = sums(dir);
    if (readFileSync(join(dir, 'SHA256SUMS'), 'utf8') !== now.sha256sums) {
      problems.push(`${version}: files don't match SHA256SUMS (a release never changes)`);
    }
    if (readFileSync(join(dir, 'integrity.json'), 'utf8') !== integrityJson(now.integrity)) {
      problems.push(`${version}: integrity.json doesn't match the files`);
    }
  }
  return problems;
}

/** Snapshots dist/ at package.json's version; an existing snapshot must be the same */
function release() {
  const { version } = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8'));
  const dist = join(pkg, 'dist');
  const dir = join(RELEASES_DIR, version);
  const built = sums(dist);
  if (existsSync(dir)) {
    if (readFileSync(join(dir, 'SHA256SUMS'), 'utf8') === built.sha256sums) {
      console.log(`ui ${version}: already released, unchanged`);
      return;
    }
    console.error(
      `ui ${version} is released with other styles: bump the version in packages/ui/package.json`
    );
    process.exit(1);
  }
  mkdirSync(dir, { recursive: true });
  for (const name of RELEASED_FILES) cpSync(join(dist, name), join(dir, name));
  writeFileSync(join(dir, 'SHA256SUMS'), built.sha256sums);
  writeFileSync(join(dir, 'integrity.json'), integrityJson(built.integrity));
  console.log(`ui ${version}: released to releases/${version}/`);
  console.log(built.sha256sums.trimEnd());
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    const problems = checkReleases();
    for (const problem of problems) console.error(problem);
    if (problems.length > 0) process.exit(1);
    console.log(`ui releases: ${releasedVersions().join(', ') || 'none'}, all match their sums`);
  } else {
    release();
  }
}
