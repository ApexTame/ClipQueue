import { setVolume, useQueue } from '~/store/queue';
import type { Source } from '~/types/media';

type TwitchPlayer = {
  addEventListener: (event: string, listener: () => void) => void;
  pause: () => void;
};

type TwitchSDK = {
  Player: {
    new (element: HTMLElement, options: Record<string, unknown>): TwitchPlayer;
    ENDED: string;
  };
};

declare global {
  interface Window {
    Twitch?: TwitchSDK;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const scripts = {
  youtube: 'https://www.youtube.com/iframe_api',
  twitch: 'https://player.twitch.tv/js/embed/v1.js',
};

type EmbedProvider = keyof typeof scripts;

const loading: Partial<Record<EmbedProvider, Promise<void>>> = {};

function loadSdk(provider: EmbedProvider) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    const timer = window.setTimeout(fail, 15000);

    function cleanup() {
      clearTimeout(timer);
      if (provider === 'youtube') delete window.onYouTubeIframeAPIReady;
      script.onload = script.onerror = null;
    }

    function ready() {
      cleanup();
      resolve();
    }

    function fail() {
      cleanup();
      script.remove();
      delete loading[provider];
      reject(new Error(`Unable to load ${provider} player`));
    }

    if (provider === 'youtube') window.onYouTubeIframeAPIReady = ready;
    else script.onload = ready;

    script.onerror = fail;
    script.src = scripts[provider];
    document.head.append(script);
  });
}

async function mountVideo(
  container: HTMLDivElement,
  source: Extract<Source, { type: 'video' }>,
  ended: () => void,
  failed: () => void,
  signal: AbortSignal,
) {
  const { default: videojs } = await import('video.js');
  if (signal.aborted) return;

  const element = container.ownerDocument.createElement('video-js');
  container.append(element);

  const hls = /\.m3u8($|\?)/i.test(source.src);
  const player = videojs(element, {
    controls: true,
    bigPlayButton: false,
    autoplay: true,
    playsinline: true,
    responsive: true,
    fill: true,
    preload: 'auto',
    // Chrome reports native HLS support but fails on some Kick transport streams.
    html5: { vhs: { overrideNative: Boolean(window.MediaSource) } },
    sources: [{ src: source.src, type: hls ? 'application/x-mpegURL' : 'video/mp4' }],
  });

  signal.addEventListener('abort', () => player.dispose());

  player.volume(useQueue.getState().volume);

  // Video.js suppresses the first mousemove after hiding the cursor.
  player.on('mouseenter', () => player.userActive(true));

  if (source.start) {
    player.one('loadedmetadata', () => player.currentTime(source.start));
  }

  player.on('volumechange', () => {
    const volume = player.volume();
    if (!signal.aborted && volume !== undefined) setVolume(volume);
  });

  player.on('ended', ended);
  player.on('error', failed);
}

async function mountEmbed(
  container: HTMLDivElement,
  source: Extract<Source, { type: 'twitch' | 'youtube' }>,
  ended: () => void,
  failed: () => void,
  signal: AbortSignal,
) {
  await (loading[source.type] ??= loadSdk(source.type));
  if (signal.aborted) return;

  const target = container.ownerDocument.createElement('div');
  container.append(target);

  if (source.type === 'youtube') {
    const player = new YT.Player(target, {
      width: '100%',
      height: '100%',
      videoId: source.videoId,
      playerVars: {
        autoplay: 1,
        playsinline: 1,
        rel: 0,
        start: Math.floor(source.start),
        ...(source.end && { end: Math.ceil(source.end) }),
      },
      events: {
        onReady: ({ target }) => {
          if (signal.aborted) return;

          if (source.end) {
            target.loadVideoById({
              videoId: source.videoId,
              startSeconds: source.start,
              endSeconds: source.end,
            });
          } else {
            target.playVideo();
          }
        },
        onStateChange: (event) => {
          if (!signal.aborted && event.data === YT.PlayerState.ENDED) ended();
        },
        onError: () => {
          if (!signal.aborted) failed();
        },
      },
    });

    signal.addEventListener('abort', () => player.destroy());
    return;
  }

  if (!window.Twitch) throw new Error('Twitch player unavailable');

  const { Player } = window.Twitch;
  const player = new Player(target, {
    width: '100%',
    height: '100%',
    video: source.videoId,
    time: source.start + 's',
    autoplay: true,
    parent: [location.hostname],
  });

  player.addEventListener(Player.ENDED, () => {
    if (!signal.aborted) ended();
  });

  signal.addEventListener('abort', () => player.pause());
}

export function mountPlayback(
  container: HTMLDivElement,
  source: Exclude<Source, { type: 'frame' }>,
  ended: () => void,
  failed: () => void,
  signal: AbortSignal,
) {
  return source.type === 'video'
    ? mountVideo(container, source, ended, failed, signal)
    : mountEmbed(container, source, ended, failed, signal);
}
