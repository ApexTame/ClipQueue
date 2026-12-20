import { getEmbed } from '../http';
import type { Media, Resolved } from '~/types/media';

export async function getVideo({ url, id }: Media, signal: AbortSignal): Promise<Resolved> {
  const details = await getEmbed(
    'https://api.streamable.com/oembed.json?url=' + encodeURIComponent(url),
    signal,
  );
  return {
    ...details,
    source: { type: 'frame', src: 'https://streamable.com/e/' + id + '?autoplay=1' },
  };
}
