import { useEffect, useRef } from 'react';
import { kickChat } from '~/api/Kick/chat';
import { twitchChat } from '~/api/Twitch/chat';
import {
  disconnect,
  dismiss,
  notify,
  roomKey,
  useConnections,
  type ChatStatus,
} from '~/store/runtime';
import { networks, type Channel } from '~/types/queue';
import { receive } from './commands';

export function connect(channel: Channel, onStatus: (value: ChatStatus) => void) {
  const controller = new AbortController();
  const { signal } = controller;

  let socket: WebSocket | undefined;
  let timer: number;
  let retries = 0;

  function close() {
    window.clearTimeout(timer);
    if (!socket) return;

    socket.onclose = socket.onmessage = socket.onopen = socket.onerror = null;
    socket.close();
    socket = undefined;
  }

  function retry() {
    if (signal.aborted) return;

    close();
    onStatus('Retrying');
    timer = window.setTimeout(start, Math.min(30000, 2000 * 2 ** retries++));
  }

  async function start() {
    onStatus('Connecting');

    try {
      const chat =
        channel.platform === 'kick'
          ? await kickChat(channel.name, signal)
          : twitchChat(channel.name);

      if (signal.aborted) return;

      socket = new WebSocket(chat.url);

      const send = (text: string) => {
        if (socket?.readyState === WebSocket.OPEN) socket.send(text);
      };

      let connected = false;

      const ready = () => {
        if (connected) return;
        connected = true;
        retries = 0;
        onStatus('Connected');
      };

      timer = window.setTimeout(retry, 15000);
      socket.onopen = () => chat.open?.(send);
      socket.onclose = socket.onerror = retry;

      socket.onmessage = ({ data }) => {
        try {
          chat.read(data, send, ready, receive);
        } catch {
          retry();
          return;
        }

        if (!connected) return;

        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          send(chat.ping);
          timer = window.setTimeout(retry, 20000);
        }, 60000);
      };
    } catch {
      retry();
    }
  }

  start();

  return () => {
    controller.abort();
    close();
  };
}

export function useChatConnections(channels: Channel[]) {
  const active = useRef(new Map<string, () => void>());

  useEffect(() => {
    const rooms = active.current;
    const nextKeys = new Set(channels.map(roomKey));

    for (const [room, stop] of rooms) {
      if (nextKeys.has(room)) continue;

      stop();
      rooms.delete(room);
      disconnect(room);
      dismiss(room);
    }

    function open(channel: Channel) {
      const room = roomKey(channel);
      const label = `${networks[channel.platform]} · ${channel.name}`;
      let last: ChatStatus | undefined;

      const retry = () => {
        rooms.get(room)?.();
        open(channel);
      };

      const stop = connect(channel, (status) => {
        useConnections.setState({ [room]: { status, retry } });
        if (status === 'Connecting' || status === last) return;

        last = status;
        if (status === 'Connected') notify('Connected to ' + label, 'success', room);
        else notify('Reconnecting to ' + label, 'error', room);
      });

      rooms.set(room, stop);
    }

    for (const channel of channels) {
      if (!rooms.has(roomKey(channel))) open(channel);
    }
  }, [channels]);

  useEffect(() => {
    const rooms = active.current;

    return () => {
      for (const [room, stop] of rooms) {
        stop();
        disconnect(room);
        dismiss(room);
      }
      rooms.clear();
    };
  }, []);
}
