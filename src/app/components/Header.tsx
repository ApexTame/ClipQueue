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

  function goHome(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      navigate('/');
    }
  }

  return (
    <header>
      <div className="brand">
        <a className="brand-mark" href="/" aria-label="Clip Queue home" onClick={goHome}>
          <span className="queue-mark" aria-hidden />
        </a>
        <div className="brand-text">
          <a className="brand-title" href="/" onClick={goHome}>
            Clip Queue
          </a>
          <a
            className="brand-repo"
            href="https://github.com/ApexTame/ClipQueue"
            target="_blank"
            rel="noreferrer"
            aria-label="Clip Queue on GitHub"
          >
            <svg aria-hidden width={11} height={11} viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.04c-3.34.73-4.04-1.61-4.04-1.61a3.18 3.18 0 0 0-1.33-1.76c-1.09-.74.08-.73.08-.73a2.52 2.52 0 0 1 1.84 1.24 2.56 2.56 0 0 0 3.5 1 2.56 2.56 0 0 1 .76-1.6c-2.67-.3-5.47-1.34-5.47-5.93a4.64 4.64 0 0 1 1.24-3.22 4.3 4.3 0 0 1 .12-3.18s1-.32 3.3 1.23a11.38 11.38 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23a4.3 4.3 0 0 1 .12 3.18 4.64 4.64 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92a2.86 2.86 0 0 1 .82 2.22v3.29c0 .32.21.7.82.58A12 12 0 0 0 12 .5Z" />
            </svg>
            <span>- ApexTame</span>
          </a>
        </div>
      </div>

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
