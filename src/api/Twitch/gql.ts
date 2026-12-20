import { request } from '../http';

export function gql(query: string, id: string, signal: AbortSignal) {
  return request('https://gql.twitch.tv/gql', signal, {
    method: 'POST',
    headers: { 'Client-Id': 'kimne78kx3ncx6brgo4mv6wki5h1ko' },
    body: JSON.stringify({ query, variables: { id } }),
  });
}
