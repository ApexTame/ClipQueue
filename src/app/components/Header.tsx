import { History, House, ListVideo, MessagesSquare, Moon, Settings, Sun } from 'lucide-react';
import { IconButton } from '~/app/components/ui';
import { navigate, routes, usePath } from '~/composables/useNavigation';
import { updateSettings, useQueue } from '~/store/queue';
import { useConnections } from '~/store/runtime';

const navIcons = {
  '/': House,
  '/queue': ListVideo,
  '/history': History,
} as const;

export function Header({ configure }: { configure: () => void }) {
  const path = usePath();
  const dark = useQueue((s) => s.settings.theme === 'dark');
  const chatConnected = useConnections((rooms) =>
    Object.values(rooms).some((room) => room.status === 'Connected'),
  );

  return (
    <header>
      <a
        className="brand"
        href="/"
        onClick={(e) => {
          if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
            e.preventDefault();
            navigate('/');
          }
        }}
      >
        <span className="queue-mark" aria-hidden />
        Clip Queue
      </a>
      <nav aria-label="Primary">
        {(Object.entries(routes) as [keyof typeof routes, string][]).map(([url, label]) => {
          const Icon = navIcons[url];
          return (
            <a
              key={url}
              href={url}
              aria-current={path === url ? 'page' : undefined}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigate(url);
                }
              }}
            >
              <Icon aria-hidden size={16} />
              {label}
            </a>
          );
        })}
      </nav>
      <div className="row tools">
        <IconButton
          label={dark ? 'Light mode' : 'Dark mode'}
          onClick={() => updateSettings({ theme: dark ? 'light' : 'dark' })}
        >
          {dark ? <Sun /> : <Moon />}
        </IconButton>
        <IconButton label="Settings" onClick={configure}>
          <Settings />
        </IconButton>
        {!chatConnected && (
          <button type="button" className="primary" onClick={configure}>
            <MessagesSquare size={16} />
            Connect chat
          </button>
        )}
      </div>
    </header>
  );
}
