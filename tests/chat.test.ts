import { afterEach, expect, it, vi } from 'vitest';
import { kickChat } from '~/api/Kick/chat';
import { twitchChat } from '~/api/Twitch/chat';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('joins public Twitch chat anonymously', () => {
  const commands: string[] = [];
  twitchChat('host').open?.((command) => commands.push(command));
  expect(commands).toEqual([
    expect.stringContaining('twitch.tv/tags'),
    expect.stringMatching(/^NICK justinfan\d{5}$/),
    'JOIN #host',
  ]);
});

it('subscribes to the configured Kick room and scopes moderation events to it', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ id: 2, user_id: 42, chatroom: { id: 3 } }))
    .mockResolvedValueOnce(Response.json({ app_key: 'sample', cluster: 'us2' }));
  vi.stubGlobal('fetch', fetch);
  const chat = await kickChat('host', new AbortController().signal);
  const send = vi.fn(),
    ready = vi.fn(),
    emit = vi.fn();
  function read(event: string, data: unknown, channel = 'chatrooms.3.v2') {
    chat.read(JSON.stringify({ event, channel, data: JSON.stringify(data) }), send, ready, emit);
  }
  read('pusher:connection_established', {});
  expect(JSON.parse(send.mock.calls[0]![0])).toMatchObject({
    event: 'pusher:subscribe',
    data: { channel: 'chatrooms.3.v2' },
  });
  read('pusher_internal:subscription_succeeded', {});
  expect(ready).toHaveBeenCalledOnce();
  const message = { id: 'a', sender: { id: 42, username: 'Host' }, content: '!queueopen' };
  read('App\\Events\\ChatMessageEvent', message, 'chatrooms.5.v2');
  read('App\\Events\\ChatMessageEvent', message);
  read('App\\Events\\MessageDeletedEvent', { message: { id: 'a' } });
  read('App\\Events\\UserBannedEvent', { user: { username: 'Viewer' } });
  expect(emit.mock.calls.map((call) => call[0])).toMatchObject([
    {
      type: 'message',
      moderator: true,
      text: '!queueopen',
      user: { identity: 'kick:host', message: 'a' },
    },
    { type: 'delete', room: 'kick:host', message: 'a' },
    { type: 'ban', room: 'kick:host', identity: 'kick:viewer' },
  ]);
});
