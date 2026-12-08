/**
 * <np-chat-offers>: in the chat list, once the user has a chat, offers what the app has and the
 * user hasn't turned on: notifications of new messages (when the app shows them,
 * `showNotifications`, and the browser hasn't asked yet). "Turn on" asks in the user's click, as
 * browsers require. "Not now" hides an offer for a week on this device. Parts: `button`.
 */

import { NpElement, npStyles } from '@nostr-post/ui/web';
import { css, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { allowNotifications, mayOfferNotifications } from '../browser/notify';
import { type ChatMessages, DEFAULT_CHAT_MESSAGES } from './chatMessages';

type Offer = 'notify';

/** How long "Not now" hides an offer */
const LATER_MS = 7 * 24 * 60 * 60 * 1000;
const laterKey = (offer: Offer) => `nostr-post-chat:offer-later:${offer}`;

const isLater = (offer: Offer): boolean => {
  try {
    return Date.now() - Number(localStorage.getItem(laterKey(offer)) ?? 0) < LATER_MS;
  } catch {
    return false;
  }
};

const setLater = (offer: Offer): void => {
  try {
    localStorage.setItem(laterKey(offer), String(Date.now()));
  } catch {
    // private mode: it's hidden for this page only
  }
};

@customElement('np-chat-offers')
export class NpChatOffers extends NpElement {
  static override styles = [
    ...npStyles,
    css`
      .notice {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--np-space-2);
        margin: var(--np-space-2) var(--np-space-3);
      }
      span {
        flex: 1;
        min-width: 10rem;
      }
    `,
  ];

  /** The account whose chats are listed */
  @property() pubkey = '';
  /** The user has a chat: offers wait until then */
  @property({ type: Boolean, attribute: false }) hasChats = false;
  @property({ attribute: false }) messages: ChatMessages = DEFAULT_CHAT_MESSAGES;

  /** Offers hidden in this page (answered, or "Not now") */
  @state() _hidden: ReadonlySet<Offer> = new Set();
  get _offer(): Offer | undefined {
    if (!this.hasChats) return undefined;
    const open = (offer: Offer) => !this._hidden.has(offer) && !isLater(offer);
    if (open('notify') && mayOfferNotifications()) return 'notify';
    return undefined;
  }

  _hide(offer: Offer): void {
    this._hidden = new Set([...this._hidden, offer]);
  }

  async _turnOn(offer: Offer): Promise<void> {
    this._hide(offer);
    await allowNotifications();
  }

  override render() {
    const m = this.messages;
    const offer = this._offer;
    if (!offer) return nothing;
    return html`<div class="notice np-message np-info" role="status">
      <span>${m.notifyOffer}</span>
      <button
        type="button"
        class="np-button np-tonal np-small"
        part="button"
        @click=${() => void this._turnOn(offer)}
      >
        ${m.offerTurnOn}
      </button>
      <button
        type="button"
        class="np-button np-text np-small"
        part="button"
        @click=${() => {
          setLater(offer);
          this._hide(offer);
        }}
      >
        ${m.offerLater}
      </button>
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-chat-offers': NpChatOffers;
  }
}
