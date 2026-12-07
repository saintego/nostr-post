/**
 * <np-field-action-panel> - a field action that has a choice (FieldAction `setting`, e.g. the
 * media plugin's photo quality): its icon button opens a panel in the page's top layer with a
 * drop zone whose button runs the action and that takes files (`onDropFiles`), and the choice,
 * each option with what it means (`<np-drop-zone>`, `<np-choice-list>` of `@nostr-post/ui`). The
 * text field's toolbar keeps only icons. Escape or a click outside closes it.
 */

import { panelPosition } from '@nostr-post/plugins/panelPosition';
import type { FieldActionSetting } from '@nostr-post/plugins/types';
import { iconOrText, NpElement, npStyles } from '@nostr-post/ui/web';
import '@nostr-post/ui/web/choice-list';
import '@nostr-post/ui/web/drop-zone';
import { html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { fieldActionStyles } from './fieldActionStyles';

/** A field action bound to its field (composerField's toolbar) */
export interface PanelFieldAction {
  icon: string;
  label: string;
  runLabel?: string;
  setting: FieldActionSetting;
  run: () => void | Promise<void>;
  dropLabel?: string;
  dropFiles?: (files: File[]) => void | Promise<void>;
}

@customElement('np-field-action-panel')
export class NpFieldActionPanel extends NpElement {
  static override styles = [...npStyles, fieldActionStyles];

  @property({ attribute: false }) action?: PanelFieldAction;

  /** The option picked here; until then the setting's value */
  @state() _value = '';
  @state() _open = false;

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._listen(false);
  }

  _panel(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>('.panel');
  }

  _listen(on: boolean): void {
    const method = on ? 'addEventListener' : 'removeEventListener';
    window[method]('scroll', this._place, true);
    window[method]('resize', this._place);
  }

  /** Next to the button, below it or above when there's more room */
  _place = (): void => {
    const panel = this._panel();
    const button = this.renderRoot.querySelector<HTMLElement>('.field-action');
    if (!panel || !button) return;
    panel.style.maxHeight = '';
    const { top, left } = panelPosition(
      button.getBoundingClientRect(),
      panel.getBoundingClientRect(),
      { width: window.innerWidth, height: window.innerHeight },
      'start'
    );
    panel.style.top = `${top}px`;
    panel.style.left = `${left}px`;
    // taller than the room on its side: it scrolls inside the window
    panel.style.maxHeight = `${window.innerHeight - top - 8}px`;
  };

  _onToggle(e: ToggleEvent): void {
    this._open = e.newState === 'open';
    this._listen(this._open);
    if (this._open) this._place();
  }

  _close(): void {
    const panel = this._panel();
    if (panel?.matches(':popover-open')) panel.hidePopover();
  }

  _run(): void {
    this._close();
    void this.action?.run();
  }

  /** Files as if dropped, when the action takes them (`addFilesToComposer`: shared files) */
  get addFiles(): ((files: File[]) => void | Promise<void>) | undefined {
    const drop = this.action?.dropFiles;
    return drop ? (files) => drop(files) : undefined;
  }

  _dropped(files: File[]): void {
    if (!this.action?.dropFiles) return;
    this._close();
    void this.action.dropFiles(files);
  }

  _pick(value: string): void {
    this._value = value;
    this.action?.setting.onChange(value);
  }

  override render() {
    const action = this.action;
    if (!action) return nothing;
    const { setting } = action;
    const selected = this._value || setting.value;
    return html`
      <button
        type="button"
        class="field-action np-icon-button"
        part="button"
        title=${action.label}
        aria-label=${action.label}
        aria-haspopup="dialog"
        aria-expanded=${this._open ? 'true' : 'false'}
        popovertarget="panel"
      >${iconOrText(action.icon)}</button>
      <div
        id="panel"
        class="panel"
        part="menu"
        popover="auto"
        role="dialog"
        aria-label=${action.label}
        @toggle=${this._onToggle}
      >
        <np-drop-zone
          pick="none"
          label=${action.runLabel ?? action.label}
          hint=${action.dropFiles ? (action.dropLabel ?? '') : ''}
          @choose=${this._run}
          @files=${(e: CustomEvent<File[]>) => this._dropped(e.detail)}
        ></np-drop-zone>
        <np-choice-list
          label=${setting.label}
          hint=${setting.hint ?? ''}
          value=${selected}
          .options=${setting.options}
          @change=${(e: CustomEvent<string>) => this._pick(e.detail)}
        ></np-choice-list>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'np-field-action-panel': NpFieldActionPanel;
  }
}
