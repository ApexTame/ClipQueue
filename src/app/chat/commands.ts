import { parseLink } from '~/api/parseLink';
import {
  clearQueue,
  forget,
  play,
  remove,
  setAutoplay,
  setOpen,
  submit,
  updateSettings,
  useQueue,
  withdraw,
} from '~/store/queue';
import { providerIds } from '~/types/media';
import type { ChatEvent } from '~/types/queue';

export function receive(event: ChatEvent) {
  if (event.type === 'delete') {
    withdraw((v) => v.room === event.room && v.message === event.message);
    return;
  }

  if (event.type === 'ban') {
    withdraw((v) => v.room === event.room && v.identity === event.identity);
    return;
  }

  const { user, text, moderator } = event;
  const state = useQueue.getState();
  const { ignored, prefix } = state.settings;

  const aliases = [user.name.toLowerCase(), user.identity, user.identity.split(':')[1]];
  if (ignored.some((name) => aliases.includes(name.toLowerCase()))) return;

  if (!text.startsWith(prefix)) {
    if (state.open) {
      const links = text.match(/https?:\/\/[^\s<>]+/gi) ?? [];

      for (const raw of links) {
        const cleaned = raw.replace(/[.,!?;)\]]+$/, '');
        if (parseLink(cleaned)) {
          submit(cleaned, user);
          break;
        }
      }
    }
    return;
  }

  const [rawCommand = '', ...args] = text.slice(prefix.length).trim().split(/\s+/);
  const command = rawCommand.toLowerCase();
  const arg = args[0] ?? '';
  const lowerArg = arg.toLowerCase();

  if (command === 'remove') {
    const key = parseLink(arg)?.key;
    if (key) remove(key, moderator ? undefined : user.identity);
    return;
  }

  if (!moderator) return;

  switch (command) {
    case 'open':
    case 'close':
      setOpen(command === 'open');
      break;

    case 'next':
    case 'skip':
      play(undefined, command === 'skip');
      break;

    case 'clear':
      clearQueue();
      break;

    case 'purgememory':
      forget();
      break;

    case 'autoplay':
      if (['on', '1', 'true'].includes(lowerArg)) setAutoplay(true);
      if (['off', '0', 'false'].includes(lowerArg)) setAutoplay(false);
      break;

    case 'limit':
      if (lowerArg === 'off' || /^\d{1,6}$/.test(lowerArg)) {
        updateSettings({ limit: Number(lowerArg) || 0 });
      }
      break;

    case 'ignore+':
    case 'ignore-':
      if (arg) {
        const cleaned = arg.replace(/^@/, '');
        const names = ignored.filter((n) => n.toLowerCase() !== cleaned.toLowerCase());
        if (command === 'ignore+') names.push(cleaned);
        updateSettings({ ignored: names });
      }
      break;

    case 'providers': {
      const names = args
        .join(' ')
        .toLowerCase()
        .split(/[,\s]+/);
      const enabled = providerIds.filter((p) => names.includes(p));
      if (enabled.length) updateSettings({ enabled });
      break;
    }
  }
}
