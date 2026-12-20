import { useLayoutEffect } from 'react';
import { useQueue } from '~/store/queue';
import type { Settings } from '~/types/queue';

function luminance(hex: string) {
  function channel(offset: number) {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }

  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function accentStyle(hex: string, theme: Settings['theme']) {
  const brightness = luminance(hex);

  // The higher contrast choice switches from white to black at this luminance.
  const darkInk = brightness > 0.179;
  const onDark =
    brightness < 0.26 ? `color-mix(in srgb, ${hex}, white ${brightness < 0.08 ? 56 : 32}%)` : hex;
  const onLight =
    brightness > 0.16 ? `color-mix(in srgb, ${hex}, black ${brightness > 0.45 ? 56 : 36}%)` : hex;
  const text = theme === 'dark' ? onDark : onLight;
  const lowContrast = theme === 'dark' ? brightness < 0.1 : brightness > 0.3;

  return {
    '--accent-strong': hex,
    '--accent-ui': lowContrast ? text : hex,
    '--accent': text,
    '--accent-on-dark': onDark,
    '--on-accent': darkInk ? 'black' : 'white',
    '--accent-depth': darkInk ? 'white' : 'black',
  };
}

export function useTheme(target: Document | undefined) {
  const theme = useQueue((s) => s.settings.theme);
  const accent = useQueue((s) => s.settings.accent);

  useLayoutEffect(() => {
    if (!target) return;

    const root = target.documentElement;
    root.setAttribute('data-theme', theme);

    for (const [key, value] of Object.entries(accentStyle(accent, theme))) {
      root.style.setProperty(key, value);
    }
  }, [target, theme, accent]);
}
