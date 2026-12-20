import type { Media, Resolved } from '~/types/media';
import { request } from '../http';
import { youtubeClip } from '~/types/youtube';
import { getVideo } from './getVideo';

export async function getClip(media: Media, signal: AbortSignal): Promise<Resolved> {
  const clip = youtubeClip.parse(
    await request('/api/media?provider=youtube&id=' + media.id, signal),
  );
  return getVideo(media, signal, clip);
}
