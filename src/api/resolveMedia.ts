import type { Media, Provider, Resolved } from '~/types/media';
import { getClip as kickClip } from './Kick/getClip';
import { getVideo as kickVideo } from './Kick/getVideo';
import { getVideo as streamableVideo } from './Streamable/getVideo';
import { getClip as twitchClip } from './Twitch/getClip';
import { getVideo as twitchVideo } from './Twitch/getVideo';
import { getClip as youtubeClip } from './YouTube/getClip';
import { getVideo as youtubeVideo } from './YouTube/getVideo';

type Resolver = (media: Media, signal: AbortSignal) => Promise<Resolved>;

const resolvers: Record<Provider, Resolver> = {
  'kick-clip': kickClip,
  'kick-vod': kickVideo,
  'twitch-clip': twitchClip,
  'twitch-vod': twitchVideo,
  youtube: (media, signal) =>
    media.id.length === 11 ? youtubeVideo(media, signal) : youtubeClip(media, signal),
  streamable: streamableVideo,
};

export function resolveMedia(media: Media, signal: AbortSignal) {
  return resolvers[media.provider](media, signal);
}
