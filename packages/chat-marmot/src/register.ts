/**
 * @nostr-post/chat-marmot/register - Adds Marmot to the page's chats (`accountChat`, the chat
 * elements). Its code (MLS) loads with the first chat.
 */

import { addChatTransport } from '@nostr-post/chat/browser';

addChatTransport('marmot', async () => {
  const [{ marmotTransport }, { indexedDbMarmotStorage, oneTab }] = await Promise.all([
    import('./transport'),
    import('./browser'),
  ]);
  return marmotTransport({ storage: indexedDbMarmotStorage, exclusive: oneTab });
});
