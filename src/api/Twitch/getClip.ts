import type { Media, Resolved } from '~/types/media';
import { twitchClipResponse, type TwitchClip } from '~/types/twitch';
import { gql } from './gql';

const query =
  'query Clip($id:ID!){clip(slug:$id){title createdAt thumbnailURL broadcaster{displayName} game{name} videoQualities{sourceURL} playbackAccessToken(params:{platform:"web",playerBackend:"mediaplayer",playerType:"embed"}){signature value}}}';

export function clipEmbed(id: string) {
  return 'https://clips.twitch.tv/embed?clip=' + id + '&autoplay=true&parent=' + location.hostname;
}

function directUrl(clip?: TwitchClip) {
  const src = clip?.videoQualities?.[0]?.sourceURL;
  const token = clip?.playbackAccessToken;
  if (!src || !token) return;

  const url = new URL(src);
  url.searchParams.set('sig', token.signature);
  url.searchParams.set('token', token.value);
  return url.href;
}

export async function getClip({ id, start }: Media, signal: AbortSignal): Promise<Resolved> {
  const clip = await gql(query, id, signal)
    .then((raw) => twitchClipResponse.parse(raw).data.clip)
    .catch(() => undefined);

  const src = directUrl(clip);

  return {
    title: clip?.title,
    author: clip?.broadcaster?.displayName,
    thumbnail: clip?.thumbnailURL ?? undefined,
    category: clip?.game?.name,
    created: clip?.createdAt ?? undefined,
    source: src ? { type: 'video', src, start } : { type: 'frame', src: clipEmbed(id) },
  };
}
