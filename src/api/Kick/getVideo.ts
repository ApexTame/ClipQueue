import type { Media, Resolved } from '~/types/media';
import { kickVideo } from '~/types/kick';
import { request } from '../http';

export async function getVideo({ url, id, start }: Media, signal: AbortSignal): Promise<Resolved> {
  const channel = new URL(url).pathname.split('/')[1];
  if (!channel) throw new Error('Missing Kick channel');

  const params = new URLSearchParams({ provider: 'kick', channel, id });
  const { title, author, thumbnail, src } = kickVideo.parse(
    await request('/api/media?' + params, signal),
  );

  return {
    title,
    author,
    thumbnail,
    source: { type: 'video', src, start },
  };
}
