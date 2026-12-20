import type { ChatSession } from '~/types/queue';

export function twitchChat(name: string): ChatSession {
  const room = 'twitch:' + name;

  return {
    url: 'wss://irc-ws.chat.twitch.tv:443',
    ping: 'PING :tmi.twitch.tv',

    open(send) {
      send('CAP REQ :twitch.tv/tags twitch.tv/commands twitch.tv/membership');
      send('NICK justinfan' + Math.floor(10000 + Math.random() * 90000));
      send('JOIN #' + name);
    },

    read(raw, send, ready, emit) {
      for (const line of raw.split('\r\n')) {
        if (line.startsWith('PING ')) {
          send('PONG ' + line.slice(5));
          continue;
        }

        const match = line.match(/^(?:@([^ ]+) )?:([^ ]+) (\w+) ([^ ]+)(?: :(.*))?$/);
        if (!match) continue;

        const [, metadata, source, command, target, text = ''] = match;

        if (command === 'RECONNECT' || (command === 'NOTICE' && target === '*')) {
          throw new Error('Twitch disconnected');
        }

        if (target !== '#' + name) continue;

        if (command === 'ROOMSTATE' || command === 'JOIN') {
          ready();
          continue;
        }

        const tags = Object.fromEntries((metadata ?? '').split(';').map((pair) => pair.split('=')));

        if (command === 'CLEARMSG' && tags['target-msg-id']) {
          emit({ type: 'delete', room, message: tags['target-msg-id'] });
        } else if (command === 'CLEARCHAT' && text) {
          emit({ type: 'ban', room, identity: 'twitch:' + text.toLowerCase() });
        } else if (command === 'PRIVMSG' && source && tags.id) {
          const login = source.split('!')[0]?.toLowerCase();
          if (!login) continue;

          emit({
            type: 'message',
            text,
            moderator: login === name || tags.mod === '1',
            user: {
              name: tags['display-name'] || login,
              identity: 'twitch:' + login,
              room,
              message: tags.id,
            },
          });
        }
      }
    },
  };
}
