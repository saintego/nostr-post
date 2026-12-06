/** Rumors: events with an id and an author but no signature (NIP-59) */

import { getEventHash } from 'nostr-tools/pure';
import type { EventTemplate, MessageDraft, Rumor } from './types';

export const now = (): number => Math.floor(Date.now() / 1000);

export const makeRumor = (template: EventTemplate, pubkey: string): Rumor => {
  const event = {
    kind: template.kind,
    created_at: template.created_at,
    tags: template.tags,
    content: template.content,
    pubkey,
  };
  return { ...event, id: getEventHash(event) };
};

/** A draft as the user's message; `kind` is the transport's for text unless the draft has one */
export const draftToRumor = (draft: MessageDraft, pubkey: string, textKind: number): Rumor =>
  makeRumor(
    {
      kind: draft.kind ?? textKind,
      created_at: now(),
      tags: draft.tags ?? [],
      content: draft.content,
    },
    pubkey
  );

const isTag = (tag: unknown): tag is string[] =>
  Array.isArray(tag) && tag.every((value) => typeof value === 'string');

/** A rumor read from decrypted JSON, if it is one; its id is checked, or made when missing */
export function parseRumor(json: string): Rumor | undefined {
  try {
    const e = JSON.parse(json) as Partial<Rumor> | null;
    if (!e || typeof e.kind !== 'number' || typeof e.created_at !== 'number') return undefined;
    if (typeof e.content !== 'string' || typeof e.pubkey !== 'string') return undefined;
    if (!Array.isArray(e.tags) || !e.tags.every(isTag)) return undefined;
    const rumor = makeRumor(e as EventTemplate, e.pubkey);
    return e.id === undefined || e.id === rumor.id ? rumor : undefined;
  } catch {
    return undefined;
  }
}
