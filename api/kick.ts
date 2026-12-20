import { jsonHandler } from '../src/api/server.js';
import { getChatConnection, getClip } from '../src/api/Kick/server.js';

// Kick's web API does not grant arbitrary websites cross-origin access.
export default jsonHandler((params, method) => {
  const clip = params.get('clip') ?? '';
  const channel = params.get('channel') ?? '';
  if (method === 'GET' && /^clip_[\da-z]{1,80}$/i.test(clip)) return getClip(clip);
  if (method === 'POST' && /^\d{1,12}$/.test(channel)) return getChatConnection(channel);
});
