import { z } from 'zod';

export const youtubeClip = z.object({
  videoId: z.string().length(11),
  start: z.number(),
  end: z.number(),
  title: z.string().optional(),
});

export type YouTubeClip = z.infer<typeof youtubeClip>;
