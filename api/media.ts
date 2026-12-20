import { jsonHandler } from '../src/api/server.ts';
import { getClip } from '../src/api/YouTube/getClip.server.ts';
import { getVideo } from '../src/api/Kick/server.ts';

export default jsonHandler((params, method) => {
  if (method !== 'GET') return;
  const provider = params.get('provider');
  const id = params.get('id') ?? '';
  const channel = params.get('channel') ?? '';
  if (provider === 'youtube' && /^[\w-]{12,100}$/.test(id)) return getClip(id);
  if (provider === 'kick' && /^[\w-]{1,50}$/.test(channel) && /^[\da-f-]{8,40}$/i.test(id))
    return getVideo(channel, id);
});
