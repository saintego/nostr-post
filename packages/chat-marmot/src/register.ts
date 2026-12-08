/**
 * @nostr-post/chat-marmot/register - Adds Marmot to the page's chats (`accountChat`, the chat
 * elements). Its code (MLS) loads with the first chat.
 */

import { addChatTransport } from '@nostr-post/chat/browser';
import { addKeptData, indexedDbUsage } from '@nostr-post/local/browser';

// "On this device" lists them with their size; without them Marmot chats can't be read
addKeptData({
  id: 'marmot',
  label: 'Marmot groups and keys',
  usage: () => indexedDbUsage(['nostr-post-marmot:']),
});

addChatTransport('marmot', async () => {
  const [{ marmotTransport }, { indexedDbMarmotStorage, oneTab }] = await Promise.all([
    import('./transport'),
    import('./browser'),
  ]);
  return marmotTransport({ storage: indexedDbMarmotStorage, exclusive: oneTab });
});
