import { produce } from 'immer';
import { create } from 'zustand';
import { parseLink } from '~/api/parseLink';
import { providers, providerIds, type Details } from '~/types/media';
import type { Settings, State, Submission } from '~/types/queue';

export const initial: State = {
  settings: {
    channels: [],
    theme: 'dark',
    accent: '#9146ff',
    prefix: '!queue',
    ignored: [
      'streamlabs',
      'nightbot',
      'streamelements',
      'fossabot',
      'moobot',
      'sery_bot',
      'wizebot',
      'kofistreambot',
    ],
    initiallyOpen: false,
    icons: 'colored',
    layout: 'classic',
    enabled: providerIds.filter((id) => id !== 'streamable'),
    limit: 0,
  },
  open: false,
  autoplay: false,
  volume: 1,
  queue: [],
  history: [],
  current: null,
  previous: [],
  watched: 0,
};

export const useQueue = create<State>(() => initial);

function change(recipe: (state: State) => void) {
  useQueue.setState(produce(recipe), true);
}

function rank(state: State) {
  state.queue.sort((a, b) => b.votes.length - a.votes.length);
}

export function setAutoplay(autoplay: boolean) {
  if (useQueue.getState().autoplay !== autoplay) {
    useQueue.setState({ autoplay });
  }
}

export function setVolume(volume: number) {
  if (useQueue.getState().volume !== volume) {
    useQueue.setState({ volume });
  }
}

export function updateSettings(patch: Partial<Settings>) {
  change((s) => {
    Object.assign(s.settings, patch);
  });
}

export function setOpen(value: boolean) {
  change((s) => {
    if (value && !s.open) {
      s.watched = 0;
      if (!s.queue.length) s.previous = [];
    }

    s.open = value;
  });
}

export function submit(link: string, vote?: Submission) {
  const media = parseLink(link);
  if (!media) return "That doesn't look like a supported clip or video link.";

  const state = useQueue.getState();
  if (vote && !state.open) return 'Chat submissions are closed.';

  if (!state.settings.enabled.includes(media.provider)) {
    return `Enable ${providers[media.provider]} in Settings to add this link.`;
  }

  const sender = vote ?? { name: 'You', identity: 'local', room: '', message: '' };
  const index = state.queue.findIndex((item) => item.key === media.key);

  if (index !== -1) {
    if (state.queue[index]?.votes.some((v) => v.identity === sender.identity)) {
      return 'Already in the queue.';
    }

    change((s) => {
      s.queue[index]!.votes.push(sender);
      rank(s);
    });
    return;
  }

  if (state.current?.key === media.key) return 'Already playing.';

  if (state.history.some((item) => item.key === media.key)) {
    return 'Already watched. Remove it from History to add it again.';
  }

  if (state.settings.limit && state.watched + state.queue.length >= state.settings.limit) {
    return 'Queue limit reached.';
  }

  change((s) => {
    s.queue.push({ ...media, votes: [sender] });
  });
}

export function play(key?: string, skip = false) {
  change((s) => {
    const index = key ? s.queue.findIndex((clip) => clip.key === key) : 0;
    if (index < 0) return;

    const skipped = skip && s.current !== null;
    const currentKey = s.current?.key;

    if (currentKey && s.history.some((clip) => clip.key === currentKey)) {
      s.previous.push(currentKey);
    }

    s.current = s.queue.splice(index, 1)[0] ?? null;

    if (s.current) {
      s.history.unshift(s.current);
      s.watched++;
    }

    if (skipped) {
      s.watched = Math.max(0, s.watched - 1);
    }
  });
}

export function previous() {
  change((s) => {
    const previousKey = s.previous.pop();
    const last = s.history.find((clip) => clip.key === previousKey);
    if (!last) return;

    if (s.current) {
      const key = s.current.key;
      s.queue.unshift(s.current);
      s.history = s.history.filter((clip) => clip.key !== key);
      s.watched = Math.max(0, s.watched - 1);
    }

    s.current = last;
  });
}

export function clearQueue() {
  change((s) => {
    s.queue = [];
    s.previous = [];
    s.current = null;
    s.watched = 0;
  });
}

export function remove(key: string, viewer?: string) {
  change((s) => {
    const index = s.queue.findIndex((clip) => clip.key === key);
    const clip = s.current?.key === key ? s.current : s.queue[index];
    if (!clip) return;

    if (viewer !== undefined) {
      const vote = clip.votes.findIndex((v) => v.identity === viewer);
      if (vote < 0) return;

      // A viewer can withdraw their vote without removing another viewer's submission.
      if (clip.votes.length > 1) {
        clip.votes.splice(vote, 1);

        if (index !== -1) {
          rank(s);
        } else {
          const remembered = s.history.find((entry) => entry.key === key);
          if (remembered) remembered.votes = clip.votes;
        }
        return;
      }
    }

    if (index === -1) s.current = null;
    else s.history.unshift(...s.queue.splice(index, 1));
  });
}

export function forget(key?: string) {
  change((s) => {
    s.history = key ? s.history.filter((clip) => clip.key !== key) : [];
    s.previous = key ? s.previous.filter((id) => id !== key) : [];
  });
}

export function withdraw(matches: (v: Submission) => boolean) {
  if (!useQueue.getState().queue.some((clip) => clip.votes.some(matches))) return;

  change((s) => {
    for (const clip of s.queue) {
      if (clip.votes.some(matches)) {
        clip.votes = clip.votes.filter((vote) => !matches(vote));
      }
    }

    s.queue = s.queue.filter((clip) => clip.votes.length);
    rank(s);
  });
}

export function updateDetails(key: string, details: Details) {
  change((s) => {
    const pending = s.queue.find((clip) => clip.key === key);
    if (pending) {
      Object.assign(pending, details);
      return;
    }

    if (s.current?.key === key) Object.assign(s.current, details);

    const remembered = s.history.find((clip) => clip.key === key);
    if (remembered) Object.assign(remembered, details);
  });
}
