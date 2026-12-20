import type { Media, Resolved } from '~/types/media';
import { twitchClipResponse } from '~/types/twitch';
import { gql } from './gql';

const query =
  'query Clip($id:ID!){clip(slug:$id){title createdAt durationSeconds thumbnailURL broadcaster{displayName} game{name}}}';

export function clipEmbed(id: string) {
  return (
    'https://clips.twitch.tv/embed?clip=' +
    encodeURIComponent(id) +
    '&autoplay=true&muted=false&parent=' +
    location.hostname
  );
}

export async function getClip({ id }: Media, signal: AbortSignal): Promise<Resolved> {
  const clip = await gql(query, id, signal)
    .then((raw) => twitchClipResponse.parse(raw).data.clip)
    .catch(() => undefined);

  return {
    title: clip?.title,
    author: clip?.broadcaster?.displayName,
    thumbnail: clip?.thumbnailURL ?? undefined,
    category: clip?.game?.name,
    created: clip?.createdAt ?? undefined,
    source: {
      type: 'frame',
      src: clipEmbed(id),
      ...(clip?.durationSeconds && { duration: clip.durationSeconds }),
    },
  };
}
