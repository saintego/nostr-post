import { css } from 'lit';

/** The conversation: header, messages as bubbles, and the composer under them */
export const chatStyles = css`
  :host {
    display: flex;
    flex-direction: column;
    min-height: 20rem;
    height: 100%;
    background: var(--np-color-surface);
    color: var(--np-color-on-surface);
    overflow: hidden;
    container-type: inline-size;
  }
  .header {
    display: flex;
    align-items: center;
    gap: var(--np-space-3);
    padding: var(--np-space-2) var(--np-space-3);
    border-bottom: 1px solid var(--np-color-outline-variant);
  }
  .names {
    flex: 1;
    min-width: 0;
  }
  .name {
    overflow: hidden;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .about {
    color: var(--np-color-on-surface-variant);
    font-size: var(--np-text-xs);
  }
  .header > .np-badge {
    flex-shrink: 0;
  }
  /* Narrow (phones): the badge is its lock, the name gets the room; its text stays for readers */
  @container (max-width: 30rem) {
    .header .level-text:not(:only-child) {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }
  /* The newest message stays in view: the box scrolls from its end */
  .scroll {
    display: flex;
    flex: 1;
    flex-direction: column-reverse;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .messages {
    display: flex;
    flex-direction: column;
    gap: var(--np-space-1);
    padding: var(--np-space-3);
  }
  .day {
    align-self: center;
    margin: var(--np-space-3) 0 var(--np-space-1);
    color: var(--np-color-on-surface-variant);
    font-size: var(--np-text-xs);
  }
  .row {
    display: flex;
    align-items: flex-end;
    gap: var(--np-space-1);
    max-width: min(85%, 40rem);
  }
  .row.own {
    flex-direction: row-reverse;
    align-self: flex-end;
  }
  .row.found .bubble {
    outline: 3px solid var(--np-color-primary);
    outline-offset: 2px;
  }
  .row.first {
    margin-top: var(--np-space-2);
  }
  .row .np-avatar {
    width: 2em;
    height: 2em;
    font-size: var(--np-text-sm);
  }
  .indent {
    flex: none;
    width: 2em;
    font-size: var(--np-text-sm);
  }
  .bubble {
    min-width: 0;
    padding: var(--np-space-2) var(--np-space-3);
    border-radius: var(--np-radius-lg);
    background: var(--np-color-surface-container-high);
    overflow-wrap: anywhere;
  }
  .own .bubble {
    background: var(--np-color-primary);
    color: var(--np-color-on-primary);
  }
  .own .bubble a {
    color: inherit;
  }
  /* Plugins' and apps' views bring their own colours, made for the page's surface */
  .own np-chat-lazy {
    display: block;
    padding: var(--np-space-2);
    border-radius: var(--np-radius-md);
    background: var(--np-color-surface);
    color: var(--np-color-on-surface);
  }
  .bubble :is(p, ul, ol, pre, blockquote) {
    margin: 0 0 var(--np-space-1);
  }
  .bubble pre {
    overflow-x: auto;
  }
  .author {
    color: var(--np-color-primary);
    font-size: var(--np-text-sm);
    font-weight: 600;
  }
  .quote {
    display: block;
    width: 100%;
    padding-block: 0;
    padding-inline-end: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
    margin-bottom: var(--np-space-1);
    padding-inline-start: var(--np-space-2);
    border-inline-start: 3px solid currentColor;
    font-size: var(--np-text-sm);
    opacity: 0.8;
  }
  .meta {
    display: flex;
    justify-content: flex-end;
    gap: var(--np-space-1);
    font-size: var(--np-text-xs);
    opacity: 0.75;
  }
  .gone {
    font-style: italic;
    opacity: 0.75;
  }
  .reactions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--np-space-1);
    margin: var(--np-space-1) 0;
  }
  .own .reactions {
    justify-content: flex-end;
  }
  .reactions img {
    height: 1.2em;
  }
  .quick {
    display: flex;
    padding: 0 var(--np-space-2);
  }
  .column {
    min-width: 0;
  }
  .row np-menu-button {
    opacity: 0.6;
  }
  .row np-menu-button:is(:hover, :focus-within) {
    opacity: 1;
  }
  .notice {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--np-space-2);
    margin: var(--np-space-2) var(--np-space-3);
  }
  .notice p {
    flex: 1 1 14rem;
    margin: 0;
  }
  .choice {
    display: flex;
    flex-direction: column;
    gap: var(--np-space-3);
    max-width: 30rem;
    margin: auto;
    padding: var(--np-space-4);
  }
  .choice p {
    margin: 0;
  }
`;

/** The composer */
export const inputStyles = css`
  :host {
    display: block;
    padding: var(--np-space-2) var(--np-space-3);
    /* Room for a button floating over the page's corner, e.g. the sign-in widget's */
    padding-inline-end: calc(var(--np-space-3) + var(--np-chat-end-space, 0px));
    border-top: 1px solid var(--np-color-outline-variant);
  }
  /* ＋, the box and Send: one height on the box's first line; as the box grows they stay at its
     bottom */
  .line {
    display: flex;
    align-items: flex-end;
    gap: var(--np-space-2);
  }
  .line > np-menu-button::part(button),
  .line > np-field-action-panel::part(button),
  .line > .files,
  .line > .send {
    width: 2.75em;
    height: 2.75em;
  }
  .line > .text {
    flex: 1;
    min-width: 0;
  }
  .staged {
    display: flex;
    flex-wrap: wrap;
    gap: var(--np-space-2);
    padding-bottom: var(--np-space-2);
  }
  .staged-file {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: var(--np-space-1);
    padding: var(--np-space-1);
    border: 1px solid var(--np-color-outline-variant);
    border-radius: var(--np-radius-sm);
  }
  .staged-file img {
    width: 4em;
    height: 4em;
    object-fit: cover;
    border-radius: var(--np-radius-xs);
  }
  .staged-file .name {
    max-width: 12em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: var(--np-text-sm);
  }
  .text {
    flex: 1;
    min-width: 0;
  }
  textarea {
    min-height: 2.75em;
    max-height: 10em;
    field-sizing: content;
    resize: none;
  }
  .format {
    display: flex;
    align-items: center;
    gap: var(--np-space-1);
    padding-bottom: var(--np-space-2);
  }
  .format np-markdown-toolbar {
    flex: 1;
    min-width: 0;
  }
  .context {
    display: flex;
    align-items: center;
    gap: var(--np-space-2);
    padding-bottom: var(--np-space-2);
    font-size: var(--np-text-sm);
  }
  .context span {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .security {
    padding-top: var(--np-space-1);
    color: var(--np-color-on-surface-variant);
    font-size: var(--np-text-xs);
  }
  .matches {
    display: flex;
    flex-wrap: wrap;
    gap: var(--np-space-1);
    padding-bottom: var(--np-space-2);
  }
  input[type='file'] {
    display: none;
  }
`;

/** The chat list, and the panel of list and conversation */
export const listStyles = css`
  :host {
    display: flex;
    flex-direction: column;
    height: 100%;
    background: var(--np-color-surface);
    color: var(--np-color-on-surface);
    overflow: hidden;
  }
  .top {
    display: flex;
    align-items: center;
    gap: var(--np-space-2);
    padding: var(--np-space-2) var(--np-space-3);
  }
  .top h2 {
    flex: 1;
    margin: 0;
    font-size: var(--np-text-xl);
  }
  .search {
    padding: 0 var(--np-space-3) var(--np-space-2);
  }
  .device {
    margin: 0 var(--np-space-3) var(--np-space-2);
  }
  .device p {
    margin: 0;
  }
  .device code {
    display: block;
    margin: var(--np-space-2) 0;
    font-size: var(--np-text-lg);
  }
  .rows {
    flex: 1;
    overflow-y: auto;
  }
  .rows .np-list-item + .np-list-item {
    border-top: 0;
  }
  .text {
    flex: 1;
    min-width: 0;
  }
  .text > div {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .last {
    color: var(--np-color-on-surface-variant);
    font-size: var(--np-text-sm);
  }
  .side {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: var(--np-space-1);
    color: var(--np-color-on-surface-variant);
    font-size: var(--np-text-xs);
  }
  .unread .name,
  .unread .last {
    font-weight: 600;
  }
  .form {
    display: flex;
    flex-direction: column;
    gap: var(--np-space-3);
  }
  .picked {
    display: flex;
    flex-wrap: wrap;
    gap: var(--np-space-1);
  }
  .person {
    gap: var(--np-space-1);
    max-width: 100%;
  }
  .person > span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .person .np-avatar,
  .person button {
    flex: none;
  }
  .person .np-avatar {
    width: 1.5em;
    height: 1.5em;
  }
`;

export const panelStyles = css`
  :host {
    display: block;
    height: 100%;
    min-height: 24rem;
    container-type: inline-size;
    overflow: hidden;
  }
  .panel {
    display: grid;
    grid-template-columns: minmax(16rem, 22rem) 1fr;
    height: 100%;
  }
  .panel > nostr-chat-list {
    border-inline-end: 1px solid var(--np-color-outline-variant);
  }
  .panel > * {
    min-width: 0;
    min-height: 0;
  }
  .stacked {
    grid-template-columns: 1fr;
  }
  .stacked > nostr-chat-list {
    border: 0;
  }
  .stacked.open > nostr-chat-list,
  .stacked:not(.open) > :not(nostr-chat-list) {
    display: none;
  }
  /* Going back only means something where one is shown at a time */
  .back {
    display: none;
  }
  .stacked .back {
    display: inline-grid;
  }
  @container (max-width: 44rem) {
    .auto .back {
      display: inline-grid;
    }
    .auto {
      grid-template-columns: 1fr;
    }
    .auto > nostr-chat-list {
      border: 0;
    }
    .auto.open > nostr-chat-list,
    .auto:not(.open) > :not(nostr-chat-list) {
      display: none;
    }
  }
`;
