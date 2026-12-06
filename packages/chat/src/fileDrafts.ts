/**
 * A text with files, as messages: one message where the transport's file messages are text
 * messages (Marmot, channels: the text with an `imeta` tag per file), else each file in a
 * message of its own (NIP-17's kind 15 holds one file) and the text after them.
 */

import type { MessageDraft } from './types';

export function withFiles(
  text: MessageDraft | undefined,
  files: readonly MessageDraft[]
): MessageDraft[] {
  const together = files.length > 0 && files.every((f) => f.kind === undefined);
  if (!together || text?.kind !== undefined) return [...files, ...(text ? [text] : [])];
  const base = text ?? { content: '' };
  return [
    {
      ...base,
      content: [base.content, ...files.map((f) => f.content)].filter(Boolean).join('\n'),
      tags: [...(base.tags ?? []), ...files.flatMap((f) => f.tags ?? [])],
    },
  ];
}
