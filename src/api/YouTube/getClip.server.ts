import { meta, publicPage } from '../server.ts';

export function youtubeSegment(html: string, id: string) {
  const config = html.match(/"clipConfig":(\{[^{}]{1,500}\})/)?.[1];
  const videoId = html.match(
    /"currentVideoEndpoint":.{0,1200}?"watchEndpoint":\{"videoId":"([\w-]{11})"/,
  )?.[1];

  if (!config || !videoId) throw new Error('Missing YouTube clip');

  const clip = JSON.parse(config);
  const start = Number(clip.startTimeMs) / 1000;
  const end = Number(clip.endTimeMs) / 1000;

  if (clip.postId !== id || !(start >= 0 && end > start && Number.isFinite(end))) {
    throw new Error('Invalid clip range');
  }

  return { videoId, start, end, title: meta(html, 'title') };
}

export async function getClip(id: string) {
  const html = await publicPage('https://www.youtube.com/clip/' + id);
  return youtubeSegment(html, id);
}
