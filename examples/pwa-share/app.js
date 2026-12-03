// Share into a post: the app (plain JavaScript, nostr-post's split modules from this site's root:
// GitHub Pages, PR previews; elsewhere https://saintego.github.io/nostr-post/split/…).
// - Post presets (@nostr-post/posts, /web): a composer's setup under a name: its post type, the
//   values filled in first and the composer's options (fixed and hidden fields, relays, "Upload
//   later"…), picked here and when something is shared into the app; synced between the user's
//   devices with the drafts (split/sync.js), or kept on this one. The options form is generated
//   from the composer's attributes, so a new attribute shows up here by itself.
// - Shares (@nostr-post/pwa): the shared text and link go into the preset's fields, photos into
//   its media field.
import {
  addFilesToComposer,
  applyPreset,
  composerOptionsFromForm,
  composerOptionsManifest,
  composerOptionsToForm,
  duplicatePreset,
  fetchManifestByATag,
  knownPublicKey,
  newPreset,
  onSignInNeeded,
  presetFromForm,
  presetSyncPart,
  requestSignIn,
  STANDARD_KIND1_POST_MANIFEST,
  setDryRun,
  setKnownPublicKey,
  settingsPresetStore,
  sharedFormData,
  validatePreset,
} from '../../split/base.js';
import { onShare, registerServiceWorker } from '../../split/pwa.js';
import { DEFAULT_SYNC_PARTS, startEvolustrSync } from '../../split/sync.js';

const $ = (id) => document.getElementById(id);
const composer = $('composer');
const picker = $('preset');
const dialog = $('preset-dialog');
const valuesForm = $('p-values');
const optionsForm = $('p-options');

// Test mode, app-wide: on until the user turns it off (remembered on this device)
const testMode = $('test-mode');
testMode.checked = localStorage.getItem('pwa-share:test-mode') !== '0';
setDryRun(testMode.checked);
testMode.addEventListener('change', () => {
  setDryRun(testMode.checked);
  localStorage.setItem('pwa-share:test-mode', testMode.checked ? '1' : '0');
});

// Drafts and presets sync from the start once signed in; the user can turn either off
const sync = startEvolustrSync({
  autoStart: true,
  parts: { ...DEFAULT_SYNC_PARTS, presets: presetSyncPart() },
});
$('sync').sync = sync;
const presets = settingsPresetStore(sync.settings);

let current; // the preset in use (none: a plain note)
let shared = {}; // what was shared last ({ text, url }), kept when the preset changes

function apply(preset) {
  current = preset;
  applyPreset(composer, preset, shared);
  for (const id of ['edit', 'duplicate', 'delete']) $(id).disabled = !preset;
}

async function showPresets(selectedId) {
  const list = await presets.list();
  picker.replaceChildren(
    new Option('Plain note', ''),
    ...list.map((p) => new Option(p.name, p.id, false, p.id === selectedId))
  );
}

async function choose(id) {
  const preset = id ? await presets.get(id) : undefined;
  if (preset) await presets.setLast(preset.id);
  apply(preset);
}

picker.addEventListener('change', () => void choose(picker.value));

// The preset dialog: its post type's own form for the values, the composer's options as a form
function manifestText(manifest) {
  if (!manifest) return '';
  return manifest.json ? JSON.stringify(manifest.json, null, 2) : (manifest.address ?? manifest.id);
}

function parseManifest(text) {
  const value = text.trim();
  if (!value) return undefined;
  if (value.startsWith('{')) return { json: JSON.parse(value) };
  return value.startsWith('30078:') || value.startsWith('naddr')
    ? { address: value }
    : { id: value };
}

/** The post type's manifest, to show its form (a published one is fetched) */
async function postTypeOf(manifest) {
  if (!manifest) return STANDARD_KIND1_POST_MANIFEST;
  if (manifest.json) return manifest.json;
  return (await fetchManifestByATag(manifest.address ?? manifest.id).catch(() => undefined))
    ?.manifest;
}

async function showForms(manifest, prefill, options) {
  const post = await postTypeOf(manifest);
  valuesForm.manifest = post;
  valuesForm.value = prefill ?? {};
  optionsForm.manifest = composerOptionsManifest(post);
  optionsForm.value = composerOptionsToForm(options ?? {});
}

let editing;
async function openDialog(preset) {
  editing = preset;
  $('p-name').value = preset.name;
  $('p-manifest').value = manifestText(preset.manifest);
  $('p-error').hidden = true;
  await showForms(preset.manifest, preset.composer.prefill, preset.composer);
  dialog.showModal();
}

// Another post type: its form, keeping the values and options entered so far
$('p-manifest').addEventListener('change', async () => {
  try {
    const options = composerOptionsFromForm(optionsForm.value);
    await showForms(parseManifest($('p-manifest').value), valuesForm.value, options);
    $('p-error').hidden = true;
  } catch (e) {
    $('p-error').textContent = `Not valid JSON: ${e.message}`;
    $('p-error').hidden = false;
  }
});

$('preset-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const error = $('p-error');
  try {
    const prefill = Object.fromEntries(
      Object.entries(valuesForm.value).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const preset = {
      ...editing,
      name: $('p-name').value.trim(),
      manifest: parseManifest($('p-manifest').value),
      composer: {
        ...composerOptionsFromForm(optionsForm.value),
        ...(Object.keys(prefill).length ? { prefill } : {}),
      },
    };
    if (!preset.manifest) delete preset.manifest;
    const valid = validatePreset(preset);
    if (!valid.success) throw valid.error;
    const saved = await presets.put(valid.data);
    if (!saved.success) throw saved.error;
    dialog.close();
    await showPresets(saved.data.id);
    await choose(saved.data.id);
  } catch (e) {
    error.textContent =
      e instanceof SyntaxError ? `Not valid JSON: ${e.message}` : String(e.message ?? e);
    error.hidden = false;
  }
});

$('new').addEventListener('click', () => void openDialog(newPreset('New preset')));
$('edit').addEventListener('click', () => current && void openDialog(current));
$('duplicate').addEventListener(
  'click',
  () => current && void openDialog(duplicatePreset(current, `${current.name} (copy)`))
);
$('delete').addEventListener('click', async () => {
  if (!current || !confirm(`Delete the preset “${current.name}”?`)) return;
  await presets.remove(current.id);
  await showPresets('');
  apply(undefined);
});
// The form as it is (without what was shared: it changes each time), with the preset's options
$('save-as').addEventListener('click', () => {
  const json = current?.manifest?.json;
  const { prefill: _prefill, ...options } = current?.composer ?? {};
  void openDialog(
    presetFromForm(current ? `${current.name} (copy)` : 'My preset', composer.formData, {
      manifest: current?.manifest,
      composer: options,
      skip: Object.keys(sharedFormData(json, shared)),
    })
  );
});

// The post type kept before presets, once, as a preset
async function moveOldChoice() {
  const old = localStorage.getItem('pwa-share:manifest');
  if (!old) return;
  localStorage.removeItem('pwa-share:manifest');
  try {
    const saved = await presets.put(newPreset('My post type', { manifest: parseManifest(old) }));
    if (saved.success) await presets.setLast(saved.data.id);
  } catch {
    // not a manifest: dropped
  }
}

await moveOldChoice();
const last = await presets.last();
await showPresets(last?.id);
apply(last);
// Presets changed on another device
presets.subscribe(() => void showPresets(current?.id));

// Sign-in: the nostr-shard-signer widget (bottom-right). An upload or a publish without a
// signed-in user opens it; who is signed in is known to the packages
let waitingFiles = []; // photos shared before signing in: added once signed in
window.NostrBridge?.onAuthChange((state) => {
  setKnownPublicKey(state.pubkey ?? undefined);
  if (state.loggedIn && waitingFiles.length) {
    const files = waitingFiles;
    waitingFiles = [];
    void addFilesToComposer(composer, files);
  }
});
onSignInNeeded(() => {
  window.NostrBridge?.login().catch((err) => console.error('nostr-bridge: sign-in', err));
});

// Shares: into the preset in use (the last one used), photos into its media field. Photos upload
// at once, which needs a signed-in user: shared before signing in, they wait for it
onShare(async (share) => {
  shared = { text: [share.title, share.text].filter(Boolean).join('\n'), url: share.url };
  apply(current);
  const files = share.files.map((f) => new File([f.blob], f.name, { type: f.type }));
  if (files.length === 0) return;
  if (knownPublicKey() || window.NostrBridge?.getAuthState?.().loggedIn) {
    await addFilesToComposer(composer, files);
  } else {
    waitingFiles = files;
    requestSignIn('upload');
  }
});

registerServiceWorker('sw.js');
