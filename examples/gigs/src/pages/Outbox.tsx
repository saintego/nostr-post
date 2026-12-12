/**
 * The outbox: gigs not published yet. Drafts ("Save draft"), timed gigs ("Publish at") and gigs
 * whose poster uploads later ("Upload later, on wifi"), kept in this browser. Edit opens a draft
 * in the Add a gig page. Below: syncing drafts between the user's devices, the relays' health (with Check now) and what is kept on this
 * device.
 */

import '@stufftr/local/web';
import '@stufftr/local/web/relay-health';
import '@stufftr/local/web/storage';
import '@stufftr/local/web/sync';
import { offlineCache } from '../lib/offlineCache';
import { draftLink } from '../lib/routes';
import { sync } from '../lib/sync';

export function Outbox() {
  return (
    <section className="step str-card str-outlined">
      <p className="str-hint">
        Gigs not published yet, kept in this browser: drafts, gigs to publish at a set time, and
        gigs whose poster uploads on wifi or when you choose.
      </p>
      <str-post-outbox
        onoutbox-edit={(e: CustomEvent) => {
          location.hash = draftLink((e.detail as { id: string }).id);
        }}
      />
      <str-post-sync sync={sync} />
      <h3 className="str-title">Relays</h3>
      <str-post-relay-health store={offlineCache.store} referenced show-status />
      <str-post-storage cache={offlineCache} />
    </section>
  );
}
