/**
 * Shared relay connections: one WebSocket per relay, reused by every query as its own
 * subscription (`subscribe`), instead of a new connection per query. A connection opens on its
 * first subscription and closes after being idle for a while; one that fails or closes is
 * dropped, its subscriptions told (`onError`), and the next subscription opens a new one.
 * Subscriptions with a `login` share a connection of their own, which logs in when the relay asks.
 */

import { asksForLogin, type RelayLogin, signRelayLogin } from './relayLogin';

/** What a subscription hears from its relay */
export interface SubscriptionHandlers {
  onEvent: (event: unknown) => void;
  /** The stored events were sent (NIP-01 EOSE) */
  onEose: () => void;
  /** The relay ended the subscription (NIP-01 CLOSED), with its reason */
  onClosed: (reason: string) => void;
  /** The connection failed or closed */
  onError: () => void;
}

interface Subscription {
  handlers: SubscriptionHandlers;
  filters: unknown[];
  /** Asked again after logging in: a second refusal ends it */
  retried?: boolean;
}

interface Connection {
  /** Its key in `connections`: the URL, and the account when it can log in */
  key: string;
  url: string;
  login?: RelayLogin;
  /** The relay's challenge (NIP-42 AUTH), and the login it's answered with */
  challenge?: string;
  loggedIn?: Promise<boolean>;
  loginAnswer?: { id: string; done: (ok: boolean) => void };
  ws: WebSocket;
  open: boolean;
  /** Messages sent before the connection opened */
  queue: string[];
  subs: Map<string, Subscription>;
  idleTimer?: ReturnType<typeof setTimeout>;
}

/** How long a connection without subscriptions stays open (ms) */
const IDLE_MS = 30_000;

// Module state: the open connections, by `key`
const connections = new Map<string, Connection>();

const drop = (conn: Connection): void => {
  if (connections.get(conn.key) === conn) connections.delete(conn.key);
  clearTimeout(conn.idleTimer);
  const subs = [...conn.subs.values()];
  conn.subs.clear();
  conn.loginAnswer?.done(false);
  for (const sub of subs) sub.handlers.onError();
  try {
    conn.ws.close();
  } catch {
    // already closed
  }
};

const send = (conn: Connection, message: string): void => {
  if (conn.open) conn.ws.send(message);
  else conn.queue.push(message);
};

/** Logs in once per connection; whether the relay accepted it */
const logIn = async (conn: Connection): Promise<boolean> => {
  const { login, challenge } = conn;
  const signed = login && challenge && (await signRelayLogin(conn.url, challenge, login));
  if (!signed || connections.get(conn.key) !== conn) return false;
  const answer = new Promise<boolean>((done) => {
    conn.loginAnswer = { id: signed.id, done };
  });
  send(conn, JSON.stringify(['AUTH', signed]));
  return answer;
};

/** The relay ended a subscription: asked again once logged in, if that was the reason */
const onClosed = async (conn: Connection, id: string, reason: string): Promise<void> => {
  const sub = conn.subs.get(id);
  if (!sub) return;
  if (conn.login && conn.challenge && !sub.retried && asksForLogin(reason)) {
    sub.retried = true;
    conn.loggedIn ??= logIn(conn);
    const accepted = await conn.loggedIn;
    if (conn.subs.get(id) !== sub) return; // ended meanwhile
    if (accepted) return send(conn, JSON.stringify(['REQ', id, ...sub.filters]));
  }
  sub.handlers.onClosed(reason);
};

const route = (conn: Connection, raw: unknown): void => {
  let data: unknown;
  try {
    data = JSON.parse(String(raw));
  } catch {
    return;
  }
  if (!Array.isArray(data) || typeof data[1] !== 'string') return;
  const [type, id] = data;
  if (type === 'AUTH') conn.challenge = id;
  if (type === 'OK' && conn.loginAnswer?.id === id) conn.loginAnswer?.done(data[2] === true);
  const handlers = conn.subs.get(id)?.handlers;
  if (type === 'EVENT') handlers?.onEvent(data[2]);
  else if (type === 'EOSE') handlers?.onEose();
  else if (type === 'CLOSED') void onClosed(conn, id, String(data[2] ?? ''));
};

const connect = (key: string, url: string, login?: RelayLogin): Connection => {
  const ws = new WebSocket(url);
  const conn: Connection = { key, url, login, ws, open: false, queue: [], subs: new Map() };
  ws.onopen = () => {
    conn.open = true;
    for (const message of conn.queue) ws.send(message);
    conn.queue = [];
  };
  ws.onmessage = (message) => route(conn, message.data);
  ws.onerror = () => drop(conn);
  ws.onclose = () => drop(conn);
  connections.set(key, conn);
  return conn;
};

/** Closes the connection once it has had no subscriptions for IDLE_MS */
const closeWhenIdle = (conn: Connection): void => {
  clearTimeout(conn.idleTimer);
  if (conn.subs.size > 0) return;
  conn.idleTimer = setTimeout(() => {
    if (conn.subs.size === 0) drop(conn);
  }, IDLE_MS);
  // Node: an idle connection's timer doesn't keep the process alive
  (conn.idleTimer as { unref?: () => void }).unref?.();
};

/**
 * Subscribes to `filters` on a relay over its shared connection; returns the unsubscribe, which
 * closes the subscription (NIP-01 CLOSE) and lets an idle connection close later. `login` logs in if
 * the relay asks (NIP-42).
 */
export function subscribe(
  url: string,
  filters: unknown[],
  handlers: SubscriptionHandlers,
  login?: RelayLogin
): () => void {
  const key = login ? `${url} ${login.pubkey}` : url;
  const conn = connections.get(key) ?? connect(key, url, login);
  clearTimeout(conn.idleTimer);
  const subId = Math.random().toString(36).slice(2, 12);
  conn.subs.set(subId, { handlers, filters });
  send(conn, JSON.stringify(['REQ', subId, ...filters]));
  return () => {
    if (!conn.subs.delete(subId)) return;
    if (connections.get(key) === conn) send(conn, JSON.stringify(['CLOSE', subId]));
    closeWhenIdle(conn);
  };
}

/** The relays with an open or opening connection (for tests and diagnostics) */
export const pooledRelays = (): string[] => [...connections.values()].map((c) => c.url);
