import type { Media, Provider } from '~/types/media';

const twitchHosts = ['twitch.tv', 'm.twitch.tv', 'clips.twitch.tv'];
const kickHosts = ['kick.com', 'clkick.com'];
const youtubeHosts = [
  'youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'youtu.be',
];

function item(provider: Provider, id: string, url: string, start = 0): Media {
  return { provider, id, url, start, key: `${provider}:${id}:${start}` };
}

function timestamp(url: URL) {
  const raw =
    url.searchParams.get('t') ??
    url.searchParams.get('start') ??
    url.searchParams.get('time') ??
    url.hash.slice(1).replace(/^t=/, '');

  if (/^\d{1,8}$/.test(raw)) return Number(raw);

  if (/^\d{1,3}:\d\d(:\d\d)?$/.test(raw)) {
    return raw.split(':').reduce((total, part) => total * 60 + Number(part), 0);
  }

  if (!/^(\d{1,7}[hms]){1,3}$/i.test(raw)) return 0;

  return [...raw.toLowerCase().matchAll(/(\d+)([hms])/g)].reduce(
    (total, [, n, unit]) => total + Number(n) * (unit === 'h' ? 3600 : unit === 'm' ? 60 : 1),
    0,
  );
}

function parseTwitch(url: URL) {
  const path = url.pathname;
  const vod = path.match(/^\/(?:[\w-]+\/)?videos?\/(\d+)\/?$/)?.[1];

  if (vod) {
    const start = timestamp(url);
    return item(
      'twitch-vod',
      vod,
      `https://www.twitch.tv/videos/${vod}${start ? `?t=${start}s` : ''}`,
      start,
    );
  }

  const slug =
    url.hostname === 'clips.twitch.tv'
      ? path === '/embed'
        ? url.searchParams.get('clip')
        : path.match(/^\/(?:[\w-]+\/)?([\w-]+)\/?$/)?.[1]
      : path.match(/^\/(?:[\w-]+\/)?clips?\/([\w-]+)\/?$/)?.[1];

  if (slug && /^[\w-]{3,150}$/.test(slug)) {
    return item('twitch-clip', slug, 'https://clips.twitch.tv/' + slug);
  }
}

function parseKick(url: URL) {
  const path = url.pathname;
  const clip =
    path.match(/^\/(?:[\w-]+\/)?clips?\/(clip_[\da-z]+)\/?$/i)?.[1] ?? url.searchParams.get('clip');

  if (clip && /^clip_[\da-z]{1,80}$/i.test(clip)) {
    const channel = path.match(/^\/([\w-]+)(?:\/clips?\/.*)?\/?$/)?.[1];
    return item('kick-clip', clip, `https://kick.com/${channel ? channel + '/' : ''}clips/${clip}`);
  }

  const vod = path.match(/^\/([\w-]{1,50})\/videos?\/([\da-f-]{8,40})\/?$/i);
  if (vod) {
    const start = timestamp(url);
    return item(
      'kick-vod',
      vod[2]!.toLowerCase(),
      `https://kick.com/${vod[1]}/videos/${vod[2]}${start ? `?t=${start}` : ''}`,
      start,
    );
  }
}

function parseYouTube(url: URL) {
  const path = url.pathname;
  const clip = path.match(/^\/clip\/([\w-]{12,100})\/?$/)?.[1];
  if (clip) return item('youtube', clip, 'https://www.youtube.com/clip/' + clip);

  const id = url.hostname.endsWith('youtu.be')
    ? path.match(/^\/([\w-]+)\/?$/)?.[1]
    : path === '/watch'
      ? url.searchParams.get('v')
      : path.match(/^\/(?:live|shorts|embed|v)\/([\w-]+)\/?$/)?.[1];

  if (!id || !/^[\w-]{11}$/.test(id)) return;

  const start = timestamp(url);
  return item(
    'youtube',
    id,
    `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}` : ''}`,
    start,
  );
}

export function parseLink(raw: string): Media | undefined {
  const value = raw.trim();
  if (!value || /\s/.test(value)) return;

  const href = /^https?:\/\//i.test(value) ? value : 'https://' + value;
  if (!URL.canParse(href)) return;

  const url = new URL(href);
  if (url.username || url.password || url.port) return;

  const host = url.hostname.replace(/^www\./, '');

  if (twitchHosts.includes(host)) return parseTwitch(url);
  if (kickHosts.includes(host)) return parseKick(url);
  if (youtubeHosts.includes(host)) return parseYouTube(url);

  const streamable = url.pathname.match(/^\/(?:e\/)?(\w+)\/?$/)?.[1];
  if (host === 'streamable.com' && streamable) {
    return item('streamable', streamable, 'https://streamable.com/' + streamable);
  }
}
