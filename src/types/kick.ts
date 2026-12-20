import { z } from 'zod';

export const kickMediaUrl = z.string().startsWith('https://');

const kickClip = z.object({
  title: z.string(),
  thumbnail_url: z.string().nullish(),
  created_at: z.string().nullish(),
  channel: z.object({ username: z.string() }),
  category: z.object({ name: z.string() }).nullish(),
  playback_url: kickMediaUrl.nullish(),
  video_url: z.string().nullish(),
  clip_url: z.string().nullish(),
});

export const kickClipResponse = z.object({ data: kickClip });
export const legacyKickClipResponse = z.object({ clip: kickClip });

export const kickVideo = z.object({
  src: kickMediaUrl,
  title: z.string().optional(),
  thumbnail: kickMediaUrl.optional(),
  author: z.string(),
});

export const kickChannel = z.object({
  id: z.number(),
  user_id: z.number(),
  chatroom: z.object({ id: z.number() }),
});

export const credentials = z.object({
  app_key: z.string().regex(/^\w+$/),
  cluster: z.string().regex(/^[a-z0-9-]+$/),
});

export const handshake = z.object({
  data: z.object({
    connections: z.array(z.object({ provider: z.string(), credentials: z.unknown() })),
  }),
});

export const message = z.object({
  id: z.string(),
  content: z.string(),
  sender: z.object({
    id: z.number(),
    username: z.string(),
    identity: z.object({ badges: z.array(z.object({ type: z.string() })) }).nullish(),
  }),
});
