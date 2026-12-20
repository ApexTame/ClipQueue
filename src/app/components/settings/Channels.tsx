import { useState } from 'react';
import { CircleMinus, Plus } from 'lucide-react';
import { Platform } from '~/app/components/Platform';
import { SelectBox } from '~/app/components/ui';
import { roomKey, useConnections, type ChatStatus } from '~/store/runtime';
import { networkIds, networks, type Channel, type Network, type Settings } from '~/types/queue';

const statusLabels: Record<ChatStatus, string> = {
  Connecting: 'Connecting…',
  Connected: 'Connected',
  Retrying: 'Reconnecting…',
};

function parseChannelName(raw: string, platform: Network) {
  const value = raw.trim().toLowerCase().replace(/^[@#]/, '');
  const host = platform === 'kick' ? 'kick.com' : 'twitch.tv';

  const name = value
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '');

  const slug = name.startsWith(host + '/') ? name.slice(host.length + 1).split(/[/?#]/)[0] : name;

  return slug && (platform === 'kick' ? /^[\w-]{1,50}$/ : /^\w{1,25}$/).test(slug)
    ? slug
    : undefined;
}

export function Channels({
  channels,
  icons,
  update,
}: {
  channels: Channel[];
  icons: Settings['icons'];
  update: (channels: Channel[]) => void;
}) {
  const [input, setInput] = useState('');
  const [platform, setPlatform] = useState<Network>('twitch');
  const [error, setError] = useState('');

  function add() {
    const name = parseChannelName(input, platform);
    if (!name) return setError('Enter a valid channel name or link.');

    if (channels.some((c) => c.platform === platform && c.name === name)) {
      return setError('That channel is already added.');
    }

    update([...channels, { platform, name }]);
    setInput('');
    setError('');
  }

  return (
    <div className="field">
      <div className="field-heading">
        <b>Chat channels</b>
        <small>Collect clip links live from public Twitch and Kick chat.</small>
      </div>

      <div className="channel-input">
        <SelectBox<Network>
          label="Chat platform"
          value={platform}
          items={networkIds.map((value) => ({
            value,
            label: networks[value],
            icon: <Platform name={value} mode={icons} size={16} />,
          }))}
          onChange={(value) => {
            setPlatform(value);
            setError('');
          }}
        />

        <input
          aria-label="Channel name"
          placeholder="Channel name or link"
          value={input}
          aria-invalid={!!error}
          onChange={(e) => {
            setInput(e.target.value);
            setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
        />

        <button type="button" className="primary" onClick={add}>
          <Plus size={16} />
          Add
        </button>
      </div>

      {error && <span role="alert">{error}</span>}

      {channels.length > 0 && (
        <ul className="channel-list" aria-label="Chat channels">
          {channels.map((channel) => (
            <ChannelRow
              key={roomKey(channel)}
              channel={channel}
              icons={icons}
              remove={() => update(channels.filter((item) => item !== channel))}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function ChannelRow({
  channel,
  icons,
  remove,
}: {
  channel: Channel;
  icons: Settings['icons'];
  remove: () => void;
}) {
  const { platform, name } = channel;
  const provider = networks[platform];
  const label = `${provider} · ${name}`;
  const connection = useConnections((rooms) => rooms[roomKey(channel)]);

  return (
    <li className="row channel" aria-label={label}>
      {icons === 'disabled' ? (
        <small>{provider}</small>
      ) : (
        <Platform name={platform} mode={icons} size={16} />
      )}

      <span className="channel-name" title={label}>
        {name}
      </span>

      {connection?.status !== 'Connected' && (
        <small role="status" data-status={connection?.status}>
          {connection ? statusLabels[connection.status] : 'Save to connect'}
        </small>
      )}

      {connection?.status === 'Retrying' && (
        <button type="button" className="link" onClick={connection.retry}>
          Retry
        </button>
      )}

      <button
        type="button"
        className="danger"
        aria-label={`Remove ${name} (${provider})`}
        onClick={remove}
      >
        <CircleMinus size={15} />
        Remove
      </button>
    </li>
  );
}
