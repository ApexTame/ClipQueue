import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, Play, RotateCw } from 'lucide-react';
import { Platform } from '~/app/components/Platform';
import { useMedia } from '~/composables/useMedia';
import { useTheme } from '~/composables/useTheme';
import { play, useQueue } from '~/store/queue';
import { providers, type Source } from '~/types/media';
import type { Clip } from '~/types/queue';
import { PlayerTitle } from './Controls';
import { mountPlayback } from './playback';

function Countdown({ cancel }: { cancel: () => void }) {
  const next = useQueue((state) => state.queue[0]);

  useEffect(() => {
    const timer = window.setTimeout(() => play(), 5000);
    return () => clearTimeout(timer);
  }, []);

  if (!next) return null;

  return (
    <div className="overlay">
      <button type="button" className="countdown" onClick={cancel} aria-label="Cancel autoplay">
        <svg viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r="44" pathLength={100} />
        </svg>
        Cancel
      </button>
      <b>Up next</b>
      <button type="button" className="up-next" onClick={() => play(next.key)}>
        {next.thumbnail && <img src={next.thumbnail} alt="" />}
        <span>
          <b>{next.title || next.id}</b>
          <span>
            <Platform name={next.provider} size={14} />
            {next.author || providers[next.provider]}
          </span>
        </span>
      </button>
    </div>
  );
}

function FramePlayer({
  source,
  title,
  ended,
}: {
  source: Extract<Source, { type: 'frame' }>;
  title: string;
  ended: () => void;
}) {
  const [loaded, setLoaded] = useState(false);

  // Twitch clip iframes do not emit an ended event, so advance after the clip's duration.
  useEffect(() => {
    if (!loaded || !source.duration) return;

    const timer = window.setTimeout(ended, (source.duration + 1.5) * 1000);
    return () => window.clearTimeout(timer);
  }, [loaded, source.duration, ended]);

  return (
    <iframe
      src={source.src}
      title={title}
      allow="autoplay; fullscreen"
      allowFullScreen
      onLoad={() => setLoaded(true)}
    />
  );
}

function Playback({
  source,
  ended,
  failed,
}: {
  source: Exclude<Source, { type: 'frame' }>;
  ended: () => void;
  failed: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = ref.current!;
    const controller = new AbortController();
    const { signal } = controller;

    mountPlayback(container, source, ended, failed, signal).catch(() => {
      if (!signal.aborted) failed();
    });

    return () => {
      controller.abort();
      container.replaceChildren();
    };
  }, [source, ended, failed]);

  return (
    <div className="embed" data-vjs-player={source.type === 'video' ? '' : undefined} ref={ref} />
  );
}

function ActivePlayer({ clip }: { clip: Clip }) {
  const { data, isPending, refetch, isFetching } = useMedia(clip);
  const [error, setError] = useState(false);
  const [countdown, setCountdown] = useState(false);

  useEffect(() => {
    if (!countdown) return;

    return useQueue.subscribe((state) => {
      if (!state.autoplay || !state.queue.length) setCountdown(false);
    });
  }, [countdown]);

  const failed = useCallback(() => setError(true), []);

  const ended = useCallback(() => {
    const state = useQueue.getState();
    if (state.autoplay && state.queue.length && state.current?.key === clip.key) {
      setCountdown(true);
    }
  }, [clip.key]);

  if (isPending || (!data && isFetching)) return <span>Loading clip…</span>;

  const source = data?.source;

  if (!source || error) {
    return (
      <div className="empty">
        <b>Couldn’t load this clip</b>
        <div className="row">
          <button
            type="button"
            onClick={() => {
              setError(false);
              refetch();
            }}
          >
            <RotateCw size={15} />
            Try again
          </button>
          <a href={clip.url} target="_blank" rel="noreferrer">
            Watch original
          </a>
        </div>
      </div>
    );
  }

  return (
    <>
      {source.type === 'frame' ? (
        <FramePlayer source={source} title={clip.title || clip.id} ended={ended} />
      ) : (
        <Playback source={source} ended={ended} failed={failed} />
      )}
      {countdown && <Countdown cancel={() => setCountdown(false)} />}
    </>
  );
}

export function Player() {
  const current = useQueue((s) => s.current);
  const queued = useQueue((s) => !s.current && s.queue[0]);

  return (
    <div className="player">
      {current ? (
        <ActivePlayer clip={current} key={current.key} />
      ) : queued ? (
        <div className="empty">
          {queued.thumbnail && <img className="preview-image" src={queued.thumbnail} alt="" />}
          <b>{queued.title || queued.id}</b>
          <button type="button" className="primary" onClick={() => play()}>
            <Play size={16} />
            Start watching
          </button>
        </div>
      ) : (
        <div className="empty">
          <span className="queue-mark" aria-hidden />
          <b>Nothing playing yet</b>
          <span>Paste a link on the right or open chat submissions.</span>
        </div>
      )}
    </div>
  );
}

export function PopupPlayer() {
  const [popup, setPopup] = useState<Window | null>(null);
  const [blocked, setBlocked] = useState(false);

  useTheme(popup?.document);

  useEffect(() => {
    if (!popup) return;

    const closed = () => setPopup(null);
    const close = () => popup.close();

    popup.addEventListener('pagehide', closed);
    window.addEventListener('pagehide', close);

    return () => {
      popup.removeEventListener('pagehide', closed);
      window.removeEventListener('pagehide', close);
      close();
    };
  }, [popup]);

  function open() {
    const win = window.open('', 'clip-player', 'popup,width=1080,height=680');
    if (!win) {
      setBlocked(true);
      return;
    }

    win.document.title = 'Clip Queue — Player';
    document
      .querySelectorAll('style,link[rel=stylesheet]')
      .forEach((node) => win.document.head.append(node.cloneNode(true)));

    setPopup(win);
    setBlocked(false);
  }

  if (popup) {
    return createPortal(
      <div className="popout">
        <Player />
        <PlayerTitle />
      </div>,
      popup.document.body,
    );
  }

  return (
    <div className="row popout-launch">
      <button type="button" onClick={open}>
        <ExternalLink size={16} />
        Pop out player
      </button>
      {blocked && (
        <span role="alert">Allow pop-ups in your browser to open the player window.</span>
      )}
    </div>
  );
}
