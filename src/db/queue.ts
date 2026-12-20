import { get, set } from 'idb-keyval';
import { initial, useQueue } from '~/store/queue';
import { providerIds } from '~/types/media';
import type { State } from '~/types/queue';

const storageKey = 'clip-queue-v1';

export async function loadQueue(onFailure: (message: string) => void) {
  try {
    const saved = await get<State>(storageKey);

    if (saved && Array.isArray(saved.queue) && Array.isArray(saved.history) && saved.settings) {
      const merged = { ...initial.settings, ...saved.settings };
      const enabled = merged.enabled.filter((id) => providerIds.includes(id));
      const settings = { ...merged, enabled: enabled.length ? enabled : initial.settings.enabled };

      useQueue.setState({ ...saved, settings, open: settings.initiallyOpen }, true);
    }
  } catch {
    onFailure("Storage is unavailable — your queue won't be saved after a reload.");
  }

  useQueue.subscribe(async (state) => {
    try {
      await set(storageKey, state);
    } catch {
      onFailure("Couldn't save your queue to browser storage.");
    }
  });
}
