import { z } from 'zod';

const channel = z.object({ displayName: z.string() }).nullish();

const details = z.object({
  title: z.string(),
  createdAt: z.string().nullish(),
  game: z.object({ name: z.string() }).nullish(),
});

const twitchVideo = details.extend({
  owner: channel,
  thumbnailURLs: z.array(z.string()).nullish(),
});

const twitchClip = details.extend({
  broadcaster: channel,
  thumbnailURL: z.string().nullish(),
  durationSeconds: z.number().positive().nullish(),
});

export const twitchVideoResponse = z.object({ data: z.object({ video: twitchVideo }) });
export const twitchClipResponse = z.object({ data: z.object({ clip: twitchClip }) });
