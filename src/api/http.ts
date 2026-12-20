import { z } from 'zod';
import type { Details } from '~/types/media';

const embedMetadata = z.object({
  title: z.string(),
  author_name: z.string().optional(),
  thumbnail_url: z.string().optional(),
});

export async function request(
  url: string,
  signal: AbortSignal,
  options: RequestInit = {},
): Promise<unknown> {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  });
  if (!response.ok) throw new Error('Provider returned ' + response.status);
  return response.json();
}

export async function getEmbed(endpoint: string, signal: AbortSignal): Promise<Details> {
  const info = await request(endpoint, signal)
    .then((raw) => embedMetadata.parse(raw))
    .catch(() => undefined);
  return { title: info?.title, author: info?.author_name, thumbnail: info?.thumbnail_url };
}
