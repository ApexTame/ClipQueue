import { jsonHandler } from '../src/api/server.js';
import { getClip } from '../src/api/YouTube/getClip.server.js';
import { getVideo } from '../src/api/Kick/server.js';

export default jsonHandler((params, method) => {
  if (method !== 'GET') return;
  const provider = params.get('provider');
  const id = params.get('id') ?? '';
  const channel = params.get('channel') ?? '';
  if (provider === 'youtube' && /^[\w-]{12,100}$/.test(id)) return getClip(id);
  if (provider === 'kick' && /^[\w-]{1,50}$/.test(channel) && /^[\da-f-]{8,40}$/i.test(id))
    return getVideo(channel, id);
});
