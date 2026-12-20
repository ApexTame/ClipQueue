import { beforeEach, expect, it, vi } from 'vitest';
import {
  initial,
  useQueue,
  play,
  previous,
  submit,
  updateSettings,
  setOpen,
  clearQueue,
  remove,
  forget,
} from '~/store/queue';
import { receive } from '~/app/chat/commands';
import { twitchChat } from '~/api/Twitch/chat';

const first = 'https://clips.twitch.tv/ExampleClip';
const second = 'https://youtu.be/dQw4w9WgXcQ';
const third = 'https://kick.com/test/clips/clip_ABC';
const viewer = { identity: 'twitch:viewer', name: 'Viewer', message: 'a', room: 'twitch:host' };
const kick = { ...viewer, identity: 'kick:viewer', room: 'kick:host' };
const state = useQueue.getState;
beforeEach(() => {
  useQueue.setState(initial, true);
});

it('accepts host links while closed and deduplicates aliases across chat platforms', () => {
  expect(submit(first, viewer)).toMatch(/closed/);
  submit(second);
  setOpen(true);
  submit(first, viewer);
  submit('https://twitch.tv/name/clip/ExampleClip', viewer);
  expect(state().queue[1]?.votes).toHaveLength(1);
  submit(first, kick);
  expect(state().queue[0]?.votes).toHaveLength(2);
  receive({ type: 'delete', room: kick.room, message: kick.message });
  expect(state().queue.find((c) => c.id === 'ExampleClip')?.votes).toEqual([viewer]);
  receive({ type: 'ban', room: viewer.room, identity: viewer.identity });
  expect(state().queue.map((c) => c.id)).toEqual(['dQw4w9WgXcQ']);
});

it('keeps other votes on viewer removal and lets moderators remove the whole clip', () => {
  setOpen(true);
  submit(first, viewer);
  submit(first, kick);
  const text = '!queueremove ' + first;
  receive({ type: 'message', text, user: viewer, moderator: false });
  expect(state().queue[0]?.votes).toEqual([kick]);
  submit(first, viewer);
  play();
  receive({ type: 'message', text, user: kick, moderator: false });
  expect(state().current?.votes).toEqual([viewer]);
  expect(state().history[0]?.votes).toEqual([viewer]);
  receive({ type: 'message', text, user: kick, moderator: true });
  expect(state().current).toBeNull();
});

it('allows boosts at the limit and frees a place on skip', () => {
  updateSettings({ limit: 2 });
  setOpen(true);
  submit(first);
  submit(second);
  submit(first, kick);
  play();
  expect(state().current?.votes).toHaveLength(2);
  expect(submit(third)).toMatch(/limit/);
  play(undefined, true);
  expect(submit(third)).toBeUndefined();
  expect(state().queue).toHaveLength(1);
});

it('preserves order when going back and keeps removed clips in memory', () => {
  submit(first);
  submit(second);
  submit(third);
  const id = state().queue[2]!.key;
  play(id);
  play();
  previous();
  expect(state().current?.key).toBe(id);
  expect(state().queue.map((c) => c.id)).toEqual(['ExampleClip', 'dQw4w9WgXcQ']);
  remove(state().queue[0]!.key);
  clearQueue();
  expect(submit(first)).toMatch(/History/);
  expect(submit(second)).toBeUndefined();
  forget();
  expect(submit(first)).toBeUndefined();
  expect(state().queue).toHaveLength(2);
});

it('respects moderator roles, ignored chatters and provider restrictions', () => {
  const message = (text: string, moderator = false, user = viewer) =>
    receive({ type: 'message', moderator, user, text });
  message('!queueopen');
  expect(state().open).toBe(false);
  message('!queueopen', true);
  message('!queueproviders youtube', true);
  message(first);
  message(second);
  message('!queueclear');
  message('!queueremove ' + second, false, kick);
  expect(state().queue).toHaveLength(1);
  message('!queueremove ' + second);
  expect(state().queue).toHaveLength(0);
  message('!queueignore+ kick:viewer', true);
  message('!queueclose', true, kick);
  expect(state().open).toBe(true);
  message('!queueignore- @kick:viewer', true);
  message('!queueAUTOPLAY ON', true, kick);
  expect(state().autoplay).toBe(true);
  message('!queueautoplay off', true, kick);
  expect(state().autoplay).toBe(false);
  message('!queueLimit 3', true, kick);
  expect(state().settings.limit).toBe(3);
  message('!queuelimit OFF', true, kick);
  expect(state().settings.limit).toBe(0);
  message('check https://example.com and https://youtu.be/ScPX26pdQik', false, viewer);
  expect(state().queue).toHaveLength(1);
  message('!queuenext', true, kick);
  expect(state().current?.id).toBe('ScPX26pdQik');
  message('!queuepurgememory', false, viewer);
  expect(state().history).toHaveLength(2);
  message('!queuePURGEMEMORY', true, kick);
  expect(state().history).toHaveLength(0);
});

it('handles Twitch IRC messages, deleted links and timeouts', () => {
  const session = twitchChat('host');
  const emit = vi.fn();
  session.read(
    '@display-name=Viewer;id=abc;mod=1 :viewer!viewer@host PRIVMSG #host :!queueopen\r\n@target-msg-id=abc :tmi.twitch.tv CLEARMSG #host :text\r\n:tmi.twitch.tv CLEARCHAT #host :viewer\r\n',
    vi.fn(),
    vi.fn(),
    emit,
  );
  expect(emit.mock.calls.map((c) => c[0])).toMatchObject([
    { type: 'message', moderator: true, text: '!queueopen', user: { identity: 'twitch:viewer' } },
    { type: 'delete', message: 'abc' },
    { type: 'ban', identity: 'twitch:viewer' },
  ]);
});
