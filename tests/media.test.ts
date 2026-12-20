import type { IncomingMessage, ServerResponse } from 'node:http';
import { describe, expect, it } from 'vitest';
import kickHandler from '../api/kick';
import mediaHandler from '../api/media';
import { parseLink } from '~/api/parseLink';
import { youtubeSegment } from '~/api/YouTube/getClip.server';

describe('provider links', () => {
  it.each([
    ['youtu.be/dQw4w9WgXcQ?t=10', 'youtube:dQw4w9WgXcQ:10'],
    ['https://youtube.com/shorts/dQw4w9WgXcQ', 'youtube:dQw4w9WgXcQ:0'],
    ['https://www.youtube.com/live/dQw4w9WgXcQ?start=3900', 'youtube:dQw4w9WgXcQ:3900'],
    [
      'https://www.youtube.com/clip/UgytZKpehg-hEMBSn3F4AaABCQ',
      'youtube:UgytZKpehg-hEMBSn3F4AaABCQ:0',
    ],
    ['https://www.twitch.tv/videos/12345', 'twitch-vod:12345:0'],
    ['https://m.twitch.tv/videos/12345?t=1h23m4s', 'twitch-vod:12345:4984'],
    ['https://clips.twitch.tv/embed?clip=Clip_Name', 'twitch-clip:Clip_Name:0'],
    ['https://twitch.tv/example/clip/Clip_Name', 'twitch-clip:Clip_Name:0'],
    ['https://clkick.com/example/clips/clip_123?foo=bar', 'kick-clip:clip_123:0'],
    ['https://kick.com/example?clip=clip_123', 'kick-clip:clip_123:0'],
    [
      'https://kick.com/example/videos/01a28a4e-1618-7311-a03c-80621a388900?t=01:20',
      'kick-vod:01a28a4e-1618-7311-a03c-80621a388900:80',
    ],
    ['https://streamable.com/a4bc', 'streamable:a4bc:0'],
  ])('normalizes %s', (link, key) => expect(parseLink(link)?.key).toBe(key));

  it.each([
    'https://nottwitch.tv/videos/123',
    'https://kick.com.evil.org/clips/clip_ABCD',
    'https://kick.com/example',
    'javascript:alert(1)',
    'https://youtube.com/watch?v=bad',
    'https://user@twitch.tv/videos/1',
  ])('rejects %s', (link) => expect(parseLink(link)).toBeUndefined());

  it('requires matching clip bounds before embedding a YouTube clip', () => {
    const html =
      '{"clipConfig":{"postId":"example","startTimeMs":"29000","endTimeMs":"39700"},"currentVideoEndpoint":{"watchEndpoint":{"videoId":"ScPX26pdQik"}}}';
    expect(youtubeSegment(html, 'example')).toMatchObject({
      videoId: 'ScPX26pdQik',
      start: 29,
      end: 39.7,
    });
    expect(() => youtubeSegment(html, 'different')).toThrow();
  });

  it('rejects invalid methods and identifiers on server handlers', async () => {
    async function invoke(
      handler: typeof kickHandler,
      method: string,
      url: string,
    ): Promise<number> {
      let status = 200;
      const res = {
        setHeader: () => {},
        writeHead(code: number) {
          status = code;
          return this;
        },
        end: () => {},
      };
      await handler({ method, url } as IncomingMessage, res as unknown as ServerResponse);
      return status;
    }

    expect(await invoke(kickHandler, 'GET', '/?clip=../evil')).toBe(400);
    expect(await invoke(kickHandler, 'POST', '/?clip=clip_abc')).toBe(400);
    expect(await invoke(kickHandler, 'POST', '/?channel=notanumber')).toBe(400);
    expect(await invoke(mediaHandler, 'POST', '/?provider=youtube&id=UgytZKpehg-hEMBSn3F4')).toBe(
      400,
    );
    expect(await invoke(mediaHandler, 'GET', '/?provider=youtube&id=short')).toBe(400);
    expect(await invoke(mediaHandler, 'GET', '/?provider=kick&channel=a/b&id=12345678')).toBe(400);
  });
});
