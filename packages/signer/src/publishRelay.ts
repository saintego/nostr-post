/** Sending one event to one relay, over a connection of its own */

import { isDryRun, logDryRunEvent } from './dryRun';
import type { SignedEvent } from './index';
import { publishCapture } from './publishSigned';
import { asksForLogin, type RelayLogin, signRelayLogin } from './relayLogin';

/** Options of publishing */
export interface PublishOptions {
  /** Send to the relays also in dry-run mode (publishing logged events for real) */
  ignoreDryRun?: boolean;
  /** Send to the relays also while a capture is on (`setPublishCapture`) */
  ignoreCapture?: boolean;
  /** Logs in when the relay asks for it (NIP-42); without it such a relay refuses the event */
  login?: RelayLogin;
}

/** Hands the event to the capture, if one is on: true when it took it */
export const captured = (
  event: SignedEvent,
  relays: string[],
  options: PublishOptions
): boolean => {
  const handler = options.ignoreCapture ? undefined : publishCapture();
  handler?.(event, relays);
  return !!handler;
};

const TIMEOUT_MS = 10_000;

const sendEvent = (event: SignedEvent, relayUrl: string, login?: RelayLogin): Promise<boolean> =>
  new Promise((resolve, reject) => {
    const ws = new WebSocket(relayUrl);
    let challenge: string | undefined;
    let loginId: string | undefined;
    let timeout: ReturnType<typeof setTimeout>;
    const fail = (message: string) => {
      clearTimeout(timeout);
      ws.close();
      reject(new Error(message));
    };
    const wait = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => fail(`Timeout connecting to ${relayUrl}`), TIMEOUT_MS);
    };
    const logIn = async (asked: string, as: RelayLogin, reason: string) => {
      clearTimeout(timeout); // the signer may ask the user
      const signed = await signRelayLogin(relayUrl, asked, as);
      if (!signed) return fail(reason);
      loginId = signed.id;
      wait();
      ws.send(JSON.stringify(['AUTH', signed]));
    };
    const onLoggedIn = (ok: unknown, reason: unknown) => {
      if (ok === true) ws.send(JSON.stringify(['EVENT', event]));
      else fail(String(reason || 'The relay refused the login'));
    };
    const onSent = (ok: unknown, reason: unknown) => {
      if (ok === true) {
        clearTimeout(timeout);
        ws.close();
        resolve(true);
      } else if (login && challenge && !loginId && asksForLogin(reason)) {
        void logIn(challenge, login, String(reason));
      } else fail(String(reason || 'Relay rejected event'));
    };
    wait();
    ws.onopen = () => ws.send(JSON.stringify(['EVENT', event]));
    ws.onmessage = (message) => {
      try {
        const data = JSON.parse(message.data);
        if (data[0] === 'AUTH') challenge = String(data[1]);
        if (data[0] === 'OK') (data[1] === loginId ? onLoggedIn : onSent)(data[2], data[3]);
      } catch {
        // Ignore parse errors, wait for OK
      }
    };
    ws.onerror = () => fail(`Failed to connect to ${relayUrl}`);
    ws.onclose = () => fail(`${relayUrl} closed the connection`);
  });

/**
 * Publish a signed event to a single relay. In dry-run mode it is only logged.
 */
export function publishToRelay(
  event: SignedEvent,
  relayUrl: string,
  options: PublishOptions = {}
): Promise<boolean> {
  if (captured(event, [relayUrl], options)) return Promise.resolve(true);
  if (isDryRun() && !options.ignoreDryRun) {
    logDryRunEvent(event, [relayUrl]);
    return Promise.resolve(true);
  }
  return sendEvent(event, relayUrl, options.login);
}
