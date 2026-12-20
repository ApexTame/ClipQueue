import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { resolveMedia } from '~/api/resolveMedia';
import { updateDetails } from '~/store/queue';
import type { Clip } from '~/types/queue';

export function useMedia(clip: Clip) {
  const query = useQuery({
    queryKey: ['media', clip.key],
    queryFn: ({ signal }) => resolveMedia(clip, signal),
    staleTime: 60000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });

  const { data } = query;

  useEffect(() => {
    if (!data) return;

    // Playback URLs expire. Keep only display metadata in the saved queue.
    const { title, author, thumbnail, category, created } = data;
    updateDetails(clip.key, { title, author, thumbnail, category, created });
  }, [data, clip.key]);

  return query;
}
