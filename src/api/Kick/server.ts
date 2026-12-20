import { credentials, handshake, kickClipResponse } from '../../types/kick.js';
import { request } from '../http.js';
import { meta, publicPage } from '../server.js';

export async function getClip(id: string) {
  const raw = await request('https://web.kick.com/api/v1/clips/' + id, AbortSignal.timeout(10000));
  const { data } = kickClipResponse.parse(raw);
  if (!data.playback_url) throw new Error('Missing Kick playback URL');
  return { data };
}

export async function getVideo(channel: string, id: string) {
  const html = await publicPage(`https://kick.com/${channel}/videos/${id}`);
  const src = meta(html, 'video');
  if (!src?.startsWith('https://')) throw new Error('Missing recording');
  return {
    src,
    title: meta(html, 'image:alt') || meta(html, 'title'),
    thumbnail: meta(html, 'image'),
    author: channel,
  };
}

export async function getChatConnection(channelId: string) {
  const raw = await request(
    `https://web.kick.com/api/v1/realtime/channels/${channelId}/chat/connection`,
    AbortSignal.timeout(10000),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client: { id: crypto.randomUUID(), type: 'web' },
        capabilities: { accepted_providers: [{ provider: 'pusher' }] },
      }),
    },
  );
  const provider = handshake
    .parse(raw)
    .data.connections.find((entry) => entry.provider === 'pusher');
  return credentials.parse(provider?.credentials);
}
