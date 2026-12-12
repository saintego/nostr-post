/** Text of <str-markdown-wysiwyg>, in English; apps replace any of it (`messages`) */

export interface MarkdownWysiwygMessages {
  /** Asked for a link's address */
  linkUrl: string;
  /** What Code puts in when nothing is selected, selected to type over */
  code: string;
}

export const DEFAULT_MARKDOWN_WYSIWYG_MESSAGES: MarkdownWysiwygMessages = {
  linkUrl: 'Link address',
  code: 'code',
};
