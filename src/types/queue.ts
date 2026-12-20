import type { Details, Media, Provider } from './media';

export const networks = { twitch: 'Twitch', kick: 'Kick' } as const;
export type Network = keyof typeof networks;
export const networkIds = Object.keys(networks) as Network[];

export type Channel = { platform: Network; name: string };
export type Submission = { name: string; identity: string; message: string; room: string };
export type Clip = Media & Details & { votes: Submission[] };

export type ChatEvent =
  | { type: 'message'; user: Submission; text: string; moderator: boolean }
  | { type: 'delete'; room: string; message: string }
  | { type: 'ban'; room: string; identity: string };

export interface ChatSession {
  url: string;
  open?: (send: (text: string) => void) => void;
  read: (
    raw: string,
    send: (text: string) => void,
    ready: () => void,
    emit: (event: ChatEvent) => void,
  ) => void;
  ping: string;
}

export interface Settings {
  channels: Channel[];
  theme: 'dark' | 'light';
  accent: string;
  prefix: string;
  ignored: string[];
  initiallyOpen: boolean;
  icons: 'colored' | 'grayscale' | 'disabled';
  layout: 'classic' | 'spotlight' | 'fullscreen';
  enabled: Provider[];
  limit: number;
}

export interface State {
  settings: Settings;
  open: boolean;
  autoplay: boolean;
  volume: number;
  queue: Clip[];
  history: Clip[];
  current: Clip | null;
  previous: string[];
  watched: number;
}
