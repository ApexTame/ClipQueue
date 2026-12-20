import type { Media, Resolved } from '~/types/media';
import type { YouTubeClip } from '~/types/youtube';
import { getEmbed } from '../http';

export async function getVideo(
  media: Media,
  signal: AbortSignal,
  segment?: YouTubeClip,
): Promise<Resolved> {
  const videoId = segment?.videoId ?? media.id;

  const info = await getEmbed(
    'https://www.youtube.com/oembed?format=json&url=' +
      encodeURIComponent('https://www.youtube.com/watch?v=' + videoId),
    signal,
  );

  return {
    title: segment?.title || info.title,
    author: info.author,
    thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    source: {
      type: 'youtube',
      videoId,
      start: segment?.start ?? media.start,
      ...(segment && { end: segment.end }),
    },
  };
}
