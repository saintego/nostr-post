// The chat as an app (plain JavaScript, nostr-post's split modules from this site's root; elsewhere
// https://saintego.github.io/nostr-post/split/…). The chat is <nostr-chat-panel>; this file adds
// several accounts, notifications for all of them, and the settings.
import {
  accountChat,
  allowNotifications,
  browserChatSigner,
  bunkerBackend,
  closeChat,
  connectBunker,
  createAccounts,
  fetchProfiles,
  followColorScheme,
  followPageSigner,
  groupSpace,
  nameOf,
  notificationsAllowed,
  pageBackend,
  pictureOf,
  showNotifications,
} from '../../split/chat.js';
import { registerServiceWorker } from '../../split/pwa.js';

const $ = (id) => document.getElementById(id);
const panel = $('panel');
const switcher = $('accounts');

// Accounts: the page's signer has one at a time, each bunker answers for its own
const openPage = (url) => window.open(url, '_blank', 'noopener');
const accounts = createAccounts({
  backends: [pageBackend(browserChatSigner()), bunkerBackend(openPage)],
  storage: localStorage,
});
const chats = new Map(); // by pubkey
let stops = [];

const openChat = async ({ pubkey }) => {
  const chat = await accountChat(pubkey, accounts.signer(pubkey)).catch(() => undefined);
  if (chat) chats.set(pubkey, chat);
};

async function showAccounts() {
  const active = accounts.active();
  const items = await Promise.all(
    accounts.list().map(async ({ pubkey }) => {
      const chat = chats.get(pubkey);
      const unread = (await chat?.list())?.reduce((sum, c) => sum + c.unread, 0) ?? 0;
      return {
        id: pubkey,
        name: nameOf(pubkey),
        picture: pictureOf(pubkey),
        unread: unread + (chat?.locked() ?? 0),
        detail: accounts.ready(pubkey) ? '' : 'Switch to it in your signer to write',
      };
    })
  );
  switcher.accounts = items;
  switcher.active = active?.pubkey ?? '';
}

async function update() {
  await Promise.all(accounts.list().map(openChat));
  for (const stop of stops) stop();
  const all = [...chats.values()];
  stops = [
    ...all.map((chat) => chat.subscribe(() => void showAccounts())),
    showNotifications(all, {
      icon: 'icon-192.png',
      isShown: (n) =>
        n.pubkey === accounts.active()?.pubkey && n.conversation.id === panel.conversation,
      onClick: ({ pubkey, conversation }) => openConversation(pubkey, conversation.id),
    }),
  ];
  const active = accounts.active();
  panel.chat = active && chats.get(active.pubkey);
  // Messages that came while another account was signed in
  if (active && accounts.ready(active.pubkey)) void panel.chat?.unlock();
  await fetchProfiles(accounts.list().map((a) => a.pubkey));
  await showAccounts();
}

async function openConversation(pubkey, id) {
  accounts.switchTo(pubkey);
  panel.chat = chats.get(pubkey);
  await panel.updateComplete;
  panel.conversation = id;
}

accounts.subscribe(() => void update());
followPageSigner(accounts);
void update();

switcher.addEventListener('account-select', (e) => accounts.switchTo(e.detail));
switcher.addEventListener('account-add', () => $('add-account').showModal());
switcher.addEventListener('account-remove', async (e) => {
  const pubkey = e.detail;
  if (!confirm(`Remove ${nameOf(pubkey)} from this device?`)) return;
  if (window.NostrBridge?.getAuthState().pubkey === pubkey) await window.NostrBridge.logout();
  chats.delete(pubkey);
  await closeChat(pubkey);
  accounts.remove(pubkey);
});

$('sign-in').addEventListener('click', async () => {
  $('add-account').close();
  // The signer has one account at a time: the one it has now stays in the list
  if (window.NostrBridge?.getAuthState().loggedIn) await window.NostrBridge.logout();
  await window.NostrBridge?.login();
});
$('bunker').addEventListener('submit', async (event) => {
  event.preventDefault();
  const error = $('bunker-error');
  error.hidden = true;
  try {
    const account = await connectBunker(new FormData(event.target).get('address'), openPage);
    accounts.add(account);
    accounts.switchTo(account.pubkey);
    $('add-account').close();
  } catch (e) {
    error.textContent = e.message ?? String(e);
    error.hidden = false;
  }
});

// Settings: the theme, notifications, and the panel's attributes
const options = $('options');
let stopScheme = () => {};
const setScheme = (scheme) => {
  stopScheme();
  stopScheme = followColorScheme(scheme);
};
options.elements.scheme.value = localStorage.getItem('chat-pwa:scheme') ?? 'system';
setScheme(options.elements.scheme.value);

const ATTRIBUTES = [
  'layout',
  'mode',
  'min-security',
  'allow-downgrade',
  'filter',
  'plugins',
  'create',
];
const showHtml = () => {
  const set = ATTRIBUTES.map((name) => [name, options.elements[name].value]).filter(([, v]) => v);
  $('html').textContent = `<nostr-chat-panel ${set.map(([n, v]) => `${n}="${v}"`).join(' ')}>`;
};
options.addEventListener('change', ({ target }) => {
  if (target.name === 'scheme') {
    localStorage.setItem('chat-pwa:scheme', target.value);
    setScheme(target.value);
  } else panel.setAttribute(target.name, target.value);
  showHtml();
});
showHtml();

const notify = $('notify');
notify.hidden = notificationsAllowed();
notify.addEventListener('click', async () => {
  notify.hidden = await allowNotifications();
});
$('open-settings').addEventListener('click', () => $('settings').showModal());

// A Marmot group's private posts (experimental): Evolu and the composer load on first use
const spaceButton = $('open-space');
const showSpaceButton = () => {
  spaceButton.hidden = !panel.conversation?.startsWith('marmot:');
};
panel.addEventListener('chat-select', showSpaceButton);
panel.addEventListener('chat-open', showSpaceButton);
let database;
const spacesOpen = new Map();
spaceButton.addEventListener('click', async () => {
  const { chat, conversation: id } = panel;
  const dialog = $('space');
  dialog.replaceChildren('Opening…');
  dialog.showModal();
  const [{ evoluRows, openSpaceDatabase }] = await Promise.all([
    import('../../split/sync.js'),
    import('../../split/base.js'),
  ]);
  database ??= await openSpaceDatabase();
  const rows = evoluRows(database, ['wss://free.evoluhq.com']);
  const name = chat.conversation(id)?.title || 'This chat';
  const key = `${chat.pubkey}:${id}`;
  if (!spacesOpen.has(key)) spacesOpen.set(key, groupSpace(chat, id, name, rows));
  const space = spacesOpen.get(key);
  const started = await space.start();
  if (!started.success) {
    dialog.replaceChildren(started.error.message);
    return;
  }
  const composer = document.createElement('nostr-post-composer');
  Object.assign(composer, { autoPublish: true, hideHeader: true, space: id });
  const posts = document.createElement('div');
  const show = async () => {
    const found = await space.store.query([{ kinds: [1] }]);
    posts.replaceChildren(
      ...(found.success ? found.data : []).map((event) =>
        Object.assign(document.createElement('nostr-post-view'), { event })
      )
    );
  };
  space.store.subscribe([{ kinds: [1] }], show);
  composer.addEventListener('nostr-post-published', show);
  dialog.replaceChildren(composer, posts);
  await show();
});

registerServiceWorker('sw.js');
