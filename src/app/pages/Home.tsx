import { useState } from 'react';
import { ArrowRight, MessagesSquare, Search } from 'lucide-react';
import { Platform } from '~/app/components/Platform';
import { AddLink } from '~/app/components/queue/AddLink';
import { navigate } from '~/composables/useNavigation';
import { useQueue } from '~/store/queue';

const commands = [
  ['open / close', 'Start or stop accepting clip links from chat.'],
  ['next / skip', 'Play the next clip. Skip doesn’t count toward the queue limit.'],
  ['autoplay on / autoplay off', 'Automatically play the next clip when one finishes.'],
  ['limit 10', 'Set a maximum number of clips. Use 0 to turn the limit off.'],
  ['remove URL', 'Remove a clip. Viewers can also remove links they added.'],
  ['providers youtube kick-clip', 'Choose which sites are allowed in chat.'],
  ['ignore+ name / ignore- name', 'Block or unblock a viewer from adding clips.'],
  ['clear', 'Empty the queue and stop the current clip.'],
  ['purgememory', 'Clear watch history so past clips can be added again.'],
] as const;

function CommandList() {
  const prefix = useQueue((s) => s.settings.prefix);
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  const matches = commands
    .map(([command, description]) => ({
      examples: command.split(' / ').map((part) => prefix + part),
      description,
    }))
    .filter(({ examples, description }) =>
      [...examples, description].some((text) => text.toLowerCase().includes(search)),
    );

  return (
    <section className="commands">
      <div className="row spread wrap">
        <div>
          <h2>Chat commands</h2>
          <p>Mods and broadcasters can run these in any connected chat.</p>
        </div>
        <label className="command-search">
          <Search size={15} aria-hidden />
          <input
            type="search"
            aria-label="Search commands"
            placeholder="Search commands"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <dl>
        {matches.map(({ examples, description }) => (
          <div key={examples[0]}>
            <dt>
              {examples.map((part) => (
                <code key={part}>{part}</code>
              ))}
            </dt>
            <dd>{description}</dd>
          </div>
        ))}
      </dl>
      {!matches.length && <p role="status">No commands match “{query.trim()}”.</p>}
    </section>
  );
}

export function Home({ configure }: { configure: () => void }) {
  const count = useQueue((s) => s.queue.length);
  const active = useQueue((s) => s.current);
  const channels = useQueue((s) => s.settings.channels.length);
  const goToQueue = () => navigate('/queue');

  return (
    <main className="home">
      <section className="home-hero">
        <div className="row spread wrap">
          <h1>Start watching</h1>
          <button type="button" className="link" onClick={goToQueue}>
            {active ? 'Back to player' : 'Open queue'} <ArrowRight size={16} />
          </button>
        </div>
        <p className="intro">
          {active
            ? 'Now playing · ' + (active.title || active.id)
            : 'Paste a clip or VOD link below, or connect Twitch and Kick chat to collect links live.'}
        </p>
        <AddLink onAdded={goToQueue} />
        <div className="home-status row spread wrap">
          <div className="row">
            <Platform name="twitch" size={16} />
            <Platform name="kick" size={16} />
            <Platform name="youtube" size={16} />
            <span>
              {count
                ? `${count} ${count === 1 ? 'clip' : 'clips'} in queue`
                : 'Twitch, Kick, YouTube & more'}
            </span>
          </div>
          <button type="button" className="link" onClick={configure}>
            <MessagesSquare size={15} />
            {channels ? 'Manage channels' : 'Connect chat'}
          </button>
        </div>
      </section>
      <CommandList />
    </main>
  );
}
