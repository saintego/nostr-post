import { afterEach, describe, expect, it, vi } from 'vitest';
import { createChat } from './chat';
import { EXPIRATION_TAG, expiresAt, isExpired } from './disappearing';
import { textMessage } from './messages';
import { draftToRumor } from './rumor';
import type {
  ChatMessage,
  ChatTransport,
  Conversation,
  Rumor,
  TransportContext,
  TransportSession,
} from './types';

const [me, bob] = ['1', '2'].map((c) => c.repeat(64)) as [string, string];
const T = 1_700_000_000;

describe('when a message disappears', () => {
  const at = (created_at: number, tags: string[][] = []) => ({ created_at, tags });

  it("follows the message's own tag and the chat's timer, whichever comes first", () => {
    expect(expiresAt(at(T))).toBeUndefined();
    expect(expiresAt(at(T, [[EXPIRATION_TAG, String(T + 60)]]))).toBe(T + 60);
    expect(expiresAt(at(T), { disappearAfter: 300 })).toBe(T + 300);
    expect(expiresAt(at(T, [[EXPIRATION_TAG, String(T + 600)]]), { disappearAfter: 300 })).toBe(
      T + 300
    );
    expect(expiresAt(at(T, [[EXPIRATION_TAG, 'soon']]))).toBeUndefined();
  });

  it('is gone at that time', () => {
    expect(isExpired(at(T), { disappearAfter: 60 }, T + 59)).toBe(false);
    expect(isExpired(at(T), { disappearAfter: 60 }, T + 60)).toBe(true);
    expect(isExpired(at(T), undefined, T + 1e9)).toBe(false);
  });
});

/** A transport whose messages arrive from the test, and that records what it sent */
const transport = (scope: 'chat' | 'message') => {
  const sent: Rumor[] = [];
  let context: TransportContext | undefined;
  const conversation: Conversation = {
    id: 'x:bob',
    transport: 'x',
    target: bob,
    members: [me, bob],
    admins: [me],
  };
  const session: TransportSession = {
    create: async () => ({ success: true, data: conversation }),
    open: async () => ({ success: true, data: conversation }),
    send: async (_c, rumor) => {
      sent.push(rumor);
      return { success: true, data: undefined };
    },
    reaches: async (all) => all,
    files: {} as never,
    stop: () => {},
    setDisappearing: async (c, seconds) => {
      context?.onConversation({ ...c, disappearAfter: seconds });
      return { success: true, data: undefined };
    },
  };
  const chatTransport: ChatTransport = {
    id: 'x',
    level: 'basic',
    capabilities: {
      create: ['dm'],
      invite: false,
      files: false,
      reactions: false,
      disappearing: scope,
    },
    textKind: 14,
    tagsFor: () => [],
    connect: async (c) => {
      context = c;
      return session;
    },
  };
  return {
    sent,
    chatTransport,
    receive: (message: ChatMessage) => context?.onMessage(message),
  };
};

const setup = async (scope: 'chat' | 'message') => {
  const t = transport(scope);
  const chat = await createChat({
    signer: { getPublicKey: async () => me } as never,
    transports: [t.chatTransport],
  });
  const opened = await chat.open('x', bob);
  if (!opened.success) throw opened.error;
  return { ...t, chat, id: opened.data.id };
};

describe('disappearing messages in a chat', () => {
  afterEach(() => vi.useRealTimers());

  it('tags what the user sends with the time they chose', async () => {
    vi.useFakeTimers({ now: T * 1000 });
    const { chat, id, sent } = await setup('message');
    expect(await chat.disappearing(id)).toEqual({ scope: 'message', canChange: true });
    await chat.setDisappearing(id, 3600);
    expect(await chat.disappearing(id)).toMatchObject({ after: 3600 });
    await chat.send(id, textMessage('hi'));
    expect(sent[0]?.tags).toContainEqual([EXPIRATION_TAG, String(T + 3600)]);
    chat.stop();
  });

  it("removes messages when the chat's timer is up, older ones too", async () => {
    vi.useFakeTimers({ now: T * 1000 });
    const { chat, id, receive } = await setup('chat');
    receive({
      ...draftToRumor(textMessage('old'), bob, 14),
      created_at: T - 600,
      conversation: id,
    });
    receive({ ...draftToRumor(textMessage('new'), bob, 14), conversation: id });
    expect(await chat.messages(id)).toHaveLength(2);

    expect(await chat.setDisappearing(id, 300)).toMatchObject({ success: true });
    expect(await chat.disappearing(id)).toEqual({ after: 300, scope: 'chat', canChange: true });
    expect((await chat.messages(id)).map((m) => m.content)).toEqual(['new']);

    vi.advanceTimersByTime(301_000);
    expect(await chat.messages(id)).toHaveLength(0);
    chat.stop();
  });
});
