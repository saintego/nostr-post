// Share into a post: the app (plain JavaScript, nostr-post's split modules from the CDN).
// - Post presets (@nostr-post/posts): a post type (manifest), values filled in first (hashtags,
//   links) and settings, picked here and when something is shared into the app; synced between
//   the user's devices with the drafts (split/sync.js), or kept on this one.
// - Shares (@nostr-post/pwa): the shared text and link go into the preset's fields, photos into
//   its media field.
import {
  addFilesToComposer,
  duplicatePreset,
  newPreset,
  presetFormData,
  presetFromForm,
  presetSyncPart,
  setDryRun,
  settingsPresetStore,
  sharedFormData,
  validatePreset,
} from 'https://saintego.github.io/nostr-post/split/base.js';
import { onShare, registerServiceWorker } from 'https://saintego.github.io/nostr-post/split/pwa.js';
import {
  DEFAULT_SYNC_PARTS,
  startEvolustrSync,
} from 'https://saintego.github.io/nostr-post/split/sync.js';

const $ = (id) => document.getElementById(id);
const composer = $('composer');
const picker = $('preset');
const dialog = $('preset-dialog');

// Drafts and presets sync from the start once signed in; the user can turn either off
const sync = startEvolustrSync({
  autoStart: true,
  parts: { ...DEFAULT_SYNC_PARTS, presets: presetSyncPart() },
});
$('sync').sync = sync;
const presets = settingsPresetStore(sync.settings);

let current; // the preset in use (none: a plain note)
let shared = {}; // what was shared last ({ text, url }), kept when the preset changes

const manifestOf = (preset) => preset?.manifest;

/** The composer as the preset says, with what was shared */
function apply(preset) {
  current = preset;
  const manifest = manifestOf(preset);
  composer.manifest = manifest?.json;
  composer.manifestRef = manifest?.address ?? manifest?.id;
  // A new start: the preset's values and what was shared, not what was typed before
  composer.restart(presetFormData(preset, sharedFormData(manifest?.json, shared)));
  const settings = preset?.settings ?? {};
  composer.relays = settings.relays?.length ? settings.relays : undefined;
  composer.drafts = settings.outbox === 'draft';
  composer.uploadLater = settings.outbox === 'uploadLater';
  if (settings.testMode !== undefined) setDryRun(settings.testMode);
  $('edit').disabled = $('duplicate').disabled = $('delete').disabled = !preset;
}

async function showPresets(selectedId) {
  const list = await presets.list();
  picker.replaceChildren(
    new Option('Plain note', ''),
    ...list.map((p) => new Option(p.name, p.id, false, p.id === selectedId))
  );
  return list;
}

async function choose(id) {
  const preset = id ? await presets.get(id) : undefined;
  if (preset) await presets.setLast(preset.id);
  apply(preset);
}

picker.addEventListener('change', () => void choose(picker.value));

// The preset dialog: new, edit, duplicate, "Save as preset"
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

let editing;
function openDialog(preset) {
  editing = preset;
  $('p-name').value = preset.name;
  $('p-manifest').value = manifestText(preset.manifest);
  $('p-values').value = Object.keys(preset.values).length
    ? JSON.stringify(preset.values, null, 2)
    : '';
  $('p-relays').value = (preset.settings.relays ?? []).join('\n');
  $('p-outbox').value = preset.settings.outbox ?? 'publish';
  $('p-test').checked = Boolean(preset.settings.testMode);
  $('p-error').hidden = true;
  dialog.showModal();
}

$('preset-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const error = $('p-error');
  try {
    const relays = $('p-relays').value.split(/\s+/).filter(Boolean);
    const preset = {
      ...editing,
      name: $('p-name').value.trim(),
      manifest: parseManifest($('p-manifest').value),
      values: $('p-values').value.trim() ? JSON.parse($('p-values').value) : {},
      settings: {
        ...(relays.length ? { relays } : {}),
        outbox: $('p-outbox').value,
        ...($('p-test').checked ? { testMode: true } : {}),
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

$('new').addEventListener('click', () => openDialog(newPreset('New preset')));
$('edit').addEventListener('click', () => current && openDialog(current));
$('duplicate').addEventListener(
  'click',
  () => current && openDialog(duplicatePreset(current, `${current.name} (copy)`))
);
$('delete').addEventListener('click', async () => {
  if (!current || !confirm(`Delete the preset “${current.name}”?`)) return;
  await presets.remove(current.id);
  await showPresets('');
  apply(undefined);
});
// The form as it is, without what was shared (it changes each time)
$('save-as').addEventListener('click', () => {
  const skip = Object.keys(sharedFormData(manifestOf(current)?.json, shared));
  openDialog(
    presetFromForm(current ? `${current.name} (copy)` : 'My preset', composer.formData, {
      manifest: manifestOf(current),
      settings: current?.settings,
      skip,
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

// Shares: into the preset in use (the last one used), photos into its media field
onShare(async (share) => {
  shared = { text: [share.title, share.text].filter(Boolean).join('\n'), url: share.url };
  apply(current);
  const files = share.files.map((f) => new File([f.blob], f.name, { type: f.type }));
  await addFilesToComposer(composer, files);
});

registerServiceWorker('sw.js');
