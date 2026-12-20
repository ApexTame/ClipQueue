import { Controls } from '~/app/components/player/Controls';
import { Player, PopupPlayer } from '~/app/components/player/Player';
import { QueuePanel } from '~/app/components/queue/QueuePanel';
import { useQueue } from '~/store/queue';

export function Queue() {
  const layout = useQueue((s) => s.settings.layout);
  return (
    <main className={'workspace ' + layout}>
      <div className="stage">
        {layout === 'fullscreen' ? <PopupPlayer /> : <Player />}
        <Controls />
      </div>
      <QueuePanel />
    </main>
  );
}
