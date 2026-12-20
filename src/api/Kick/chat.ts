import { credentials, kickChannel, message } from '~/types/kick';
import type { ChatSession } from '~/types/queue';
import { request } from '../http';

const ping = (event: string, data = {}) => JSON.stringify({ event: 'pusher:' + event, data });

export async function kickChat(name: string, signal: AbortSignal): Promise<ChatSession> {
  const channel = kickChannel.parse(
    await request('https://kick.com/api/v2/channels/' + encodeURIComponent(name), signal),
  );

  const raw = await request('/api/kick?channel=' + channel.id, signal, { method: 'POST' });
  const { app_key, cluster } = credentials.parse(raw);

  const subscription = `chatrooms.${channel.chatroom.id}.v2`;
  const room = 'kick:' + name;

  return {
    url: `wss://ws-${cluster}.pusher.com/app/${app_key}?protocol=7&client=js&version=8.4.0&flash=false`,
    ping: ping('ping'),
    read(raw, send, ready, emit) {
      const event = JSON.parse(raw);

      if (event.event === 'pusher:connection_established') {
        return send(ping('subscribe', { channel: subscription }));
      }

      if (event.event === 'pusher:ping') {
        return send(ping('pong'));
      }

      if (event.event === 'pusher:error' || event.event === 'pusher:subscription_error') {
        throw new Error('Kick disconnected');
      }

      if (event.channel !== subscription) return;

      if (event.event === 'pusher_internal:subscription_succeeded') {
        return ready();
      }

      const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;

      switch (event.event) {
        case 'App\\Events\\ChatMessageEvent': {
          const parsed = message.safeParse(data);
          if (!parsed.success) return;

          const { sender, content, id } = parsed.data;
          emit({
            type: 'message',
            text: content,
            user: {
              name: sender.username,
              identity: 'kick:' + sender.username.toLowerCase(),
              room,
              message: id,
            },
            moderator:
              sender.id === channel.user_id ||
              !!sender.identity?.badges.some(
                (b) => b.type === 'moderator' || b.type === 'broadcaster',
              ),
          });
          break;
        }

        case 'App\\Events\\MessageDeletedEvent':
          if (typeof data?.message?.id === 'string') {
            emit({ type: 'delete', room, message: data.message.id });
          }
          break;

        case 'App\\Events\\UserBannedEvent':
          if (typeof data?.user?.username === 'string') {
            emit({ type: 'ban', room, identity: 'kick:' + data.user.username.toLowerCase() });
          }
          break;
      }
    },
  };
}
