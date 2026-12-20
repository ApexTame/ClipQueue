import { ExternalLink, FastForward, SkipBack, SkipForward } from 'lucide-react';
import { Platform } from '~/app/components/Platform';
import { play, previous, setAutoplay, useQueue } from '~/store/queue';
import { providers } from '~/types/media';

export function PlayerTitle() {
  const clip = useQueue((s) => s.current);
  if (!clip) return null;
  const date = clip.created ? new Date(clip.created) : null;
  return (
    <div className="now">
      <a href={clip.url} target="_blank" rel="noreferrer">
        {clip.title || clip.id} <ExternalLink size={14} />
      </a>
      <div className="clip-meta">
        <span>
          <Platform name={clip.provider} size={15} />
          {clip.author || providers[clip.provider]}
          {clip.category && ' · ' + clip.category}
        </span>
        <span>
          Added by {clip.votes[0]?.name}
          {clip.votes.length > 1 && ' +' + (clip.votes.length - 1)}
        </span>
        {date && !Number.isNaN(date.getTime()) && (
          <time dateTime={date.toISOString()} title={date.toLocaleDateString('en-US')}>
            {date.toLocaleDateString('en-US', { dateStyle: 'long' })}
          </time>
        )}
      </div>
    </div>
  );
}

export function Controls() {
  const autoplay = useQueue((s) => s.autoplay);
  const limit = useQueue((s) => s.settings.limit);
  const current = useQueue((s) => !!s.current);
  const queued = useQueue((s) => s.queue.length > 0);
  const canGoBack = useQueue((s) => s.previous.length > 0);

  return (
    <div className="controls row wrap">
      <PlayerTitle />
      <div className="row wrap buttons">
        <label className="switch">
          Autoplay
          <input
            type="checkbox"
            role="switch"
            checked={autoplay}
            onChange={(e) => setAutoplay(e.target.checked)}
          />
        </label>
        {limit > 0 && (
          <button type="button" onClick={() => play(undefined, true)} disabled={!current}>
            Skip
            <FastForward size={16} />
          </button>
        )}
        <button type="button" onClick={previous} disabled={!canGoBack}>
          <SkipBack size={16} />
          Previous
        </button>
        <button
          type="button"
          className="primary"
          onClick={() => play()}
          disabled={!current && !queued}
        >
          Next
          <SkipForward size={16} />
        </button>
      </div>
    </div>
  );
}
