export const providers = {
  'twitch-clip': 'Twitch Clips',
  'twitch-vod': 'Twitch VODs',
  'kick-clip': 'Kick Clips',
  'kick-vod': 'Kick VODs',
  youtube: 'YouTube',
  streamable: 'Streamable',
} as const;

export type Provider = keyof typeof providers;

export const providerIds = Object.keys(providers) as Provider[];

export type Media = {
  provider: Provider;
  id: string;
  url: string;
  start: number;
  key: string;
};

export type Details = {
  title?: string | undefined;
  author?: string | undefined;
  thumbnail?: string | undefined;
  category?: string | undefined;
  created?: string | undefined;
};

export type Source =
  | { type: 'video'; src: string; start: number }
  | { type: 'frame'; src: string; duration?: number }
  | { type: 'youtube'; videoId: string; start: number; end?: number }
  | { type: 'twitch'; videoId: string; start: number };

export type Resolved = Details & { source: Source };
