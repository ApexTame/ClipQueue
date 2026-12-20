import { useState } from 'react';
import { Menu } from '@base-ui/react/menu';
import { ChevronDown, ListEnd, ListOrdered, Trash2 } from 'lucide-react';
import { clearQueue, setOpen, useQueue } from '~/store/queue';
import { notify } from '~/store/runtime';
import { Settings } from '../settings/Settings';
import { AddLink } from './AddLink';
import { QueuedClip } from './ClipCard';

function QueueMenu({ count }: { count: number }) {
  const [editingLimit, setEditingLimit] = useState(false);
  const limit = useQueue((s) => s.settings.limit);
  const watched = useQueue((s) => s.watched);

  return (
    <>
      <Menu.Root>
        <Menu.Trigger
          className="queue-count"
          aria-label="Queue options"
          aria-describedby="waiting-clips"
          title="Queue options"
        >
          <span id="waiting-clips">
            {count} {count === 1 ? 'clip' : 'clips'}
          </span>
          <ChevronDown size={14} />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner align="end" sideOffset={6} className="menu-position">
            <Menu.Popup className="dropdown">
              {watched > 0 && <div className="queue-played">{watched} watched</div>}
              <Menu.Item className="dropdown-item" onClick={() => setEditingLimit(true)}>
                <ListOrdered />
                Queue limit <small>{limit || 'Off'}</small>
              </Menu.Item>
              <Menu.Item
                className="dropdown-item danger"
                onClick={() => {
                  clearQueue();
                  notify('Queue cleared');
                }}
              >
                <Trash2 /> Clear queue
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      {editingLimit && <Settings limitOnly close={() => setEditingLimit(false)} />}
    </>
  );
}

export function QueuePanel() {
  const queue = useQueue((s) => s.queue);
  const open = useQueue((s) => s.open);
  const limit = useQueue((s) => s.settings.limit);
  const watched = useQueue((s) => s.watched);
  const hasChannels = useQueue((s) => s.settings.channels.length > 0);

  return (
    <aside className="panel" aria-label="Clip queue">
      <AddLink />
      <div className="submissions row spread">
        <div>
          <div className="submission-label">
            Chat submissions <span aria-hidden>–</span>
            <QueueMenu count={queue.length} />
          </div>
          {limit > 0 && (
            <div className="queue-stats">
              {queue.length + watched} of {limit} used
            </div>
          )}
        </div>
        <div className="segmented" role="group" aria-label="Chat submissions">
          {[false, true].map((value) => (
            <button
              type="button"
              key={String(value)}
              aria-pressed={open === value}
              onClick={() => setOpen(value)}
            >
              {value ? 'Open' : 'Closed'}
            </button>
          ))}
        </div>
      </div>
      {queue.length ? (
        <div className="clips">
          {queue.map((clip) => (
            <QueuedClip key={clip.key} clip={clip} />
          ))}
        </div>
      ) : (
        <div className="queue-empty">
          <ListEnd size={24} />
          <b>Queue is empty</b>
          <p>
            {!hasChannels
              ? 'Paste a link above or connect a channel in Settings.'
              : open
                ? 'Waiting for links from chat.'
                : 'Switch to Open to accept links from chat.'}
          </p>
        </div>
      )}
      <footer className="queue-footer">
        <a
          href="https://github.com/ApexTame/ClipQueue"
          target="_blank"
          rel="noreferrer"
          aria-label="Clip Queue on GitHub"
        >
          <svg aria-hidden width={15} height={15} viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.04c-3.34.73-4.04-1.61-4.04-1.61a3.18 3.18 0 0 0-1.33-1.76c-1.09-.74.08-.73.08-.73a2.52 2.52 0 0 1 1.84 1.24 2.56 2.56 0 0 0 3.5 1 2.56 2.56 0 0 1 .76-1.6c-2.67-.3-5.47-1.34-5.47-5.93a4.64 4.64 0 0 1 1.24-3.22 4.3 4.3 0 0 1 .12-3.18s1-.32 3.3 1.23a11.38 11.38 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23a4.3 4.3 0 0 1 .12 3.18 4.64 4.64 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92a2.86 2.86 0 0 1 .82 2.22v3.29c0 .32.21.7.82.58A12 12 0 0 0 12 .5Z" />
          </svg>
          <span>- ApexTame</span>
        </a>
      </footer>
    </aside>
  );
}
