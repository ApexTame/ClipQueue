import { useEffect, useState } from 'react';
import { useChatConnections } from '~/app/chat/connect';
import { Header } from '~/app/components/Header';
import { Settings } from '~/app/components/settings/Settings';
import { Toasts } from '~/app/components/Toasts';
import { History } from '~/app/pages/History';
import { Home } from '~/app/pages/Home';
import { Queue } from '~/app/pages/Queue';
import { usePath } from '~/composables/useNavigation';
import { useTheme } from '~/composables/useTheme';
import { useQueue } from '~/store/queue';

export function App() {
  const path = usePath();
  const [showSettings, setShowSettings] = useState(false);
  const open = useQueue((s) => s.open);
  const channels = useQueue((s) => s.settings.channels);

  useTheme(document);
  useChatConnections(channels);

  useEffect(() => {
    const icon = document.querySelector<HTMLLinkElement>('link[rel=icon]');
    if (icon) icon.href = open ? '/open.svg' : '/queue.svg';
    document.title = 'Clip Queue — ' + (open ? 'Open' : 'Closed');
  }, [open]);

  const configure = () => setShowSettings(true);

  return (
    <>
      <Header configure={configure} />
      <Toasts />
      {path === '/queue' ? (
        <Queue />
      ) : path === '/history' ? (
        <History />
      ) : (
        <Home configure={configure} />
      )}
      {showSettings && <Settings close={() => setShowSettings(false)} />}
    </>
  );
}
