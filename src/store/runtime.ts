import { create } from 'zustand';
import type { Channel } from '~/types/queue';

export type ChatStatus = 'Connecting' | 'Connected' | 'Retrying';

export interface Connection {
  status: ChatStatus;
  retry: () => void;
}

export interface Toast {
  id: number;
  key: string;
  message: string;
  kind: 'success' | 'error' | 'warning';
}

export function roomKey({ platform, name }: Channel) {
  return `${platform}:${name}`;
}

export const useConnections = create<Record<string, Connection>>(() => ({}));

export function disconnect(room: string) {
  const remaining = { ...useConnections.getState() };
  delete remaining[room];
  useConnections.setState(remaining, true);
}

export const useToasts = create<Toast[]>(() => []);
let nextToastId = 0;

export function notify(message: string, kind: Toast['kind'] = 'success', key = message) {
  const toast: Toast = { id: ++nextToastId, key, message, kind };
  useToasts.setState((items) => {
    const others = items.filter((item) => item.key !== key);
    const recent = others.filter((item) => item.kind !== 'warning').slice(-2);
    return [...others.filter((item) => item.kind === 'warning'), ...recent, toast];
  }, true);
}

export function dismiss(key: string) {
  useToasts.setState((items) => items.filter((item) => item.key !== key), true);
}
