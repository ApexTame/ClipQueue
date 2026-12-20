import { Film, Trash2 } from 'lucide-react';
import { Platform } from '~/app/components/Platform';
import { IconButton } from '~/app/components/ui';
import { useMedia } from '~/composables/useMedia';
import { forget, play, remove } from '~/store/queue';
import { notify } from '~/store/runtime';
import { providers } from '~/types/media';
import type { Clip } from '~/types/queue';

export function QueuedClip({ clip }: { clip: Clip }) {
  const { isPending, isError } = useMedia(clip);
  return (
    <ClipCard clip={clip} status={isPending ? 'Loading…' : isError ? 'Unavailable' : undefined} />
  );
}

export function ClipCard({
  clip,
  history = false,
  status,
}: {
  clip: Clip;
  history?: boolean;
  status?: string | undefined;
}) {
  const title = clip.title || status || clip.id;
  const content = (
    <>
      <span className="thumbnail">
        {clip.thumbnail ? <img loading="lazy" src={clip.thumbnail} alt="" /> : <Film size={24} />}
      </span>
      <span className="clip-info">
        <b title={title}>{title}</b>
        <span>
          <Platform name={clip.provider} size={14} />
          {clip.author || providers[clip.provider]}
        </span>
        <span title={clip.votes.map((v) => v.name).join(', ')}>
          Added by {clip.votes[0]?.name}
          {clip.votes.length > 1 ? ' +' + (clip.votes.length - 1) : ''}
        </span>
      </span>
    </>
  );

  return (
    <div className="clip">
      {history ? (
        <a href={clip.url} target="_blank" rel="noreferrer">
          {content}
        </a>
      ) : (
        <button type="button" className="clip-button" onClick={() => play(clip.key)}>
          {content}
        </button>
      )}
      <IconButton
        className="trash danger"
        label={history ? `Remove ${title} from history` : `Remove ${title}`}
        onClick={() => {
          if (history) forget(clip.key);
          else remove(clip.key);
          notify(history ? 'Removed from history' : 'Removed from queue');
        }}
      >
        <Trash2 />
      </IconButton>
    </div>
  );
}
