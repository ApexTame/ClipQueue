import type { Media, Resolved } from '~/types/media';
import { twitchVideoResponse } from '~/types/twitch';
import { gql } from './gql';

const query =
  'query Video($id:ID!){video(id:$id){title createdAt thumbnailURLs(width:480,height:270) owner{displayName} game{name}}}';

export async function getVideo({ id, start }: Media, signal: AbortSignal): Promise<Resolved> {
  const video = await gql(query, id, signal)
    .then((raw) => twitchVideoResponse.parse(raw).data.video)
    .catch(() => undefined);

  return {
    title: video?.title,
    author: video?.owner?.displayName,
    thumbnail: video?.thumbnailURLs?.[0],
    category: video?.game?.name,
    created: video?.createdAt ?? undefined,
    source: { type: 'twitch', videoId: id, start },
  };
}
