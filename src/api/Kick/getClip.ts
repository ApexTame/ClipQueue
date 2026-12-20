import type { Media, Resolved } from '~/types/media';
import { kickClipResponse, kickMediaUrl, legacyKickClipResponse } from '~/types/kick';
import { request } from '../http';

async function fetchClip(id: string, signal: AbortSignal) {
  try {
    return kickClipResponse.parse(await request('/api/kick?clip=' + id, signal)).data;
  } catch (error) {
    if (signal.aborted) throw error;

    const raw = await request('https://kick.com/api/v2/clips/' + id, signal);
    return legacyKickClipResponse.parse(raw).clip;
  }
}

export async function getClip({ id, start }: Media, signal: AbortSignal): Promise<Resolved> {
  const data = await fetchClip(id, signal);

  return {
    title: data.title,
    author: data.channel.username,
    category: data.category?.name,
    created: data.created_at ?? undefined,
    thumbnail: data.thumbnail_url ?? undefined,
    source: {
      type: 'video',
      start,
      src: kickMediaUrl.parse(data.playback_url || data.video_url || data.clip_url),
    },
  };
}
