import type { Provider } from '~/types/media';
import type { Network, Settings } from '~/types/queue';
import { useQueue } from '~/store/queue';

const marks = {
  twitch: (
    <>
      <path d="M6 1h16v12l-6 6h-4l-4 4v-4H2V5z" />
      <path fill="white" d="M7 3h13v9l-3.5 3.5H13l-3 3v-3H7z" />
      <path d="M11 6h2v5h-2zm5 0h2v5h-2z" />
    </>
  ),
  kick: <path d="M2 2h7v5h2V5h2V2h9v7h-3v2h-2v2h2v2h3v7h-9v-3h-2v-2H9v5H2z" />,
  youtube: (
    <>
      <path d="M12 4C1.4 4 .5 4.4.5 12S1.4 20 12 20s11.5-.4 11.5-8S22.6 4 12 4" />
      <path fill="white" d="M10 8.5v7l6-3.5z" />
    </>
  ),
  streamable: (
    <>
      <circle cx="12" cy="12" r="11" />
      <path
        d="M9 8.5H8a3.5 3.5 0 1 0 3 5.3l2-3.6a3.5 3.5 0 1 1 3 5.3h-1"
        fill="none"
        stroke="white"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </>
  ),
};

const brands = {
  twitch: 'twitch',
  'twitch-clip': 'twitch',
  'twitch-vod': 'twitch',
  kick: 'kick',
  'kick-clip': 'kick',
  'kick-vod': 'kick',
  youtube: 'youtube',
  streamable: 'streamable',
} as const satisfies Record<Provider | Network, keyof typeof marks>;

interface Props {
  name: Provider | Network;
  size?: number;
  mode?: Settings['icons'];
}

export function Platform({ name, size = 17, mode }: Props) {
  const display = useQueue((s) => mode ?? s.settings.icons);
  if (display === 'disabled') return null;

  const brand = brands[name];

  return (
    <svg
      aria-hidden
      className={display === 'colored' ? brand : 'grayscale'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
    >
      {marks[brand]}
    </svg>
  );
}
