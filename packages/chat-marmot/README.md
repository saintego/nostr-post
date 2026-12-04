# @nostr-post/chat-marmot

The Marmot transport of [`@nostr-post/chat`](../chat/README.md): private chats and groups with MLS
encryption over Nostr relays, built on [marmot-ts](https://github.com/marmot-protocol/marmot-ts).

**Experimental.** marmot-ts is alpha software: a new version may not read older groups.

```ts
import '@nostr-post/chat-marmot/register'; // the page's chats use it; loads with the first chat
```

Or add it to a chat of your own:

```ts
import { marmotTransport } from '@nostr-post/chat-marmot';
import { indexedDbMarmotStorage, oneTab } from '@nostr-post/chat-marmot/browser';

marmotTransport({ storage: indexedDbMarmotStorage, exclusive: oneTab });
```

- Members are Nostr accounts. Each of their devices has keys of its own, kept on the device: without
  them its chats can't be read.
- When the chat opens, it publishes what others need to write to the user first: a key package, and
  their inbox relays (kind 10050) if they have none. `reachable: false` leaves that out.
- `relays` and `mediaServers` are for new groups. One tab at a time runs the groups (`exclusive`).

## Limits

- Invitations are joined automatically.
- A chat is on one device of each person: the one they set up last when it started
  ([#536](https://github.com/saintego/nostr-post/issues/536)).
- A file not opened before the group changed a few times can't be opened anymore.
- Groups of more than about 150 people are too big for relays.
