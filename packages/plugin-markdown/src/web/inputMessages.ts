/** Text of <np-markdown-input>, in English; apps replace any of it (`messages`) */

import type { MarkdownToolbarMessages } from '../toolbar';

export interface MarkdownInputMessages {
  placeholder: string;
  write: string;
  preview: string;
  /** The field's length, under it */
  length: (characters: number) => string;
  /** The toolbar's names (see `MarkdownToolbarMessages`) */
  toolbar?: Partial<MarkdownToolbarMessages>;
}

export const DEFAULT_MARKDOWN_INPUT_MESSAGES: MarkdownInputMessages = {
  placeholder: 'Write your content...',
  write: 'Write',
  preview: 'Preview',
  length: (characters) => `${characters} characters · Markdown`,
};
