import { useState } from 'react';
import { Menu } from '@base-ui/react/menu';
import { ScrollArea } from '@base-ui/react/scroll-area';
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
        <ScrollArea.Root className="queue-scroll">
          <ScrollArea.Viewport className="queue-viewport">
            <ScrollArea.Content className="clips">
              {queue.map((clip) => (
                <QueuedClip key={clip.key} clip={clip} />
              ))}
            </ScrollArea.Content>
          </ScrollArea.Viewport>
          <ScrollArea.Scrollbar className="queue-scrollbar" orientation="vertical">
            <ScrollArea.Thumb className="queue-thumb" />
          </ScrollArea.Scrollbar>
        </ScrollArea.Root>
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
    </aside>
  );
}
