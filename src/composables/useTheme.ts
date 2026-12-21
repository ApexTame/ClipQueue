import { useLayoutEffect } from 'react';
import { initial, useQueue } from '~/store/queue';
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
    hex === initial.settings.accent
      ? '#748ffc'
      : brightness < 0.26
        ? `color-mix(in srgb, ${hex}, white ${brightness < 0.08 ? 56 : 32}%)`
        : hex;
  const onLight =
    brightness > 0.16 ? `color-mix(in srgb, ${hex}, black ${brightness > 0.45 ? 56 : 36}%)` : hex;
  const text = theme === 'dark' ? onDark : onLight;
  // Focus borders also need to stand out against the lighter dark-theme inputs.
  const lowContrast = theme === 'dark' ? brightness < 0.16 : brightness > 0.3;

  return {
    '--accent-strong': hex,
    '--accent-ui': lowContrast ? text : hex,
    '--accent': text,
    '--accent-on-dark': onDark,
    '--on-accent': darkInk ? 'black' : 'white',
    '--accent-depth': darkInk ? 'white' : 'black',
  };
}

export function faviconHref(accent: string, open: boolean) {
  const fill = /^#[\da-f]{6}$/i.test(accent) ? accent : initial.settings.accent;
  const dot = open
    ? '<circle cx="33" cy="32" r="6" fill="#53fc18" stroke="#111214" stroke-width="2"/>'
    : '';
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" fill="${fill}">` +
    '<path d="M9 1h22l2 3H7zm-4 5h30l2 3H3z"/>' +
    '<path fill-rule="evenodd" d="M2 11h36v17l-6 6h-6l-7 6v-6H2zm13 4v15l13-7.5z"/>' +
    dot +
    '</svg>';

  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

export function useTheme(target: Document | undefined) {
  const theme = useQueue((s) => s.settings.theme);
  const accent = useQueue((s) => s.settings.accent);
  const open = useQueue((s) => s.open);

  useLayoutEffect(() => {
    if (!target) return;

    const root = target.documentElement;
    root.setAttribute('data-theme', theme);

    for (const [key, value] of Object.entries(accentStyle(accent, theme))) {
      root.style.setProperty(key, value);
    }

    let icon = target.querySelector<HTMLLinkElement>('link[rel=icon]');
    if (!icon) {
      icon = target.createElement('link');
      icon.rel = 'icon';
      target.head.append(icon);
    }
    icon.href = faviconHref(accent, open);
  }, [target, theme, accent, open]);
}
