/**
 * <nostr-post-install>: "Install app" where the app can be installed: the browser's prompt
 * (Chrome, Edge, Android), or how to do it by hand on iOS. Hidden once installed, and where the
 * browser can't install it. `variant`: the button's look (`tonal` default, `filled`, `outlined`,
 * `text`). Fires `installed`. Parts: `button` (also in the iOS dialog: `dialog`, `header`).
 */

import { npExportParts } from '@nostr-post/ui';
import { NpElement, npStyles } from '@nostr-post/ui/web';
import '@nostr-post/ui/web/dialog-button';
import { html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import {
  type InstallState,
  installState,
  onInstallChange,
  promptInstall,
} from '../browser/install';
import { DEFAULT_INSTALL_MESSAGES, type InstallMessages } from './installMessages';
import { installStyles } from './installStyles';

@customElement('nostr-post-install')
export class NostrPostInstall extends NpElement {
  static override styles = [...npStyles, installStyles];

  @property({ attribute: false }) messages: Partial<InstallMessages> = {};
  @property() variant: 'tonal' | 'filled' | 'outlined' | 'text' = 'tonal';
  @state() _state: InstallState = installState();
  _stop?: () => void;

  get _m(): InstallMessages {
    return { ...DEFAULT_INSTALL_MESSAGES, ...this.messages };
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this._stop = onInstallChange(() => {
      this._state = installState();
      if (this._state === 'installed') this.dispatchEvent(new Event('installed'));
    });
    this._state = installState();
  }

  override disconnectedCallback(): void {
    this._stop?.();
    super.disconnectedCallback();
  }

  override updated(): void {
    this.hidden = this._state === 'installed' || this._state === 'unavailable';
  }

  override render() {
    const m = this._m;
    if (this._state === 'available') {
      return html`<button
        type="button"
        class="np-button np-${this.variant}"
        part="button"
        @click=${() => void promptInstall()}
      >
        ${m.install}
      </button>`;
    }
    if (this._state === 'manual-ios') {
      return html`<np-dialog-button
        label=${m.install}
        heading=${m.iosHeading}
        variant=${this.variant}
        exportparts=${npExportParts}
      >
        <ol>
          ${m.iosSteps.map((step) => html`<li>${step}</li>`)}
        </ol>
      </np-dialog-button>`;
    }
    return nothing;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'nostr-post-install': NostrPostInstall;
  }
}
